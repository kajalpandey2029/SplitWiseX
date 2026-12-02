import json
import re
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import List, Optional, Tuple
import httpx
from PIL import Image
from app.core.config import settings
from app.core.logging import logger
from app.schemas.receipt import ExtractedReceiptData, ReceiptLineItem

try:
    import cv2
    import numpy as np
    HAS_CV2 = True
except ImportError:
    HAS_CV2 = False

try:
    import pytesseract
    if settings.TESSERACT_CMD:
        pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_CMD
    HAS_PYTESSERACT = True
except ImportError:
    HAS_PYTESSERACT = False


CATEGORY_KEYWORDS = {
    "Food": ["restaurant", "cafe", "coffee", "pizza", "burger", "dining", "bistro", "kitchen", "zomato", "swiggy"],
    "Groceries": ["mart", "grocery", "supermarket", "fresh", "organic", "dairy", "vegetables", "bigbasket", "blinkit"],
    "Travel": ["flight", "airline", "hotel", "makemytrip", "booking", "airways", "irctc"],
    "Transport": ["uber", "ola", "fuel", "petrol", "diesel", "metro", "taxi", "parking", "toll"],
    "Utilities": ["electric", "water", "internet", "broadband", "airtel", "jio", "bill", "gas"],
    "Healthcare": ["pharmacy", "medical", "clinic", "hospital", "apollo", "medplus"],
    "Shopping": ["mall", "store", "amazon", "flipkart", "apparel", "fashion", "retail"],
    "Entertainment": ["cinema", "movie", "pvr", "inox", "netflix", "ticket"],
}


def _preprocess_image(image_path: Path) -> Image.Image:
    if HAS_CV2:
        img = cv2.imread(str(image_path))
        if img is not None:
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            # Resize up if small for better OCR accuracy
            h, w = gray.shape
            if w < 1000:
                scale = 1000.0 / max(w, 1)
                gray = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
            denoised = cv2.bilateralFilter(gray, 9, 75, 75)
            thresh = cv2.adaptiveThreshold(
                denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 11
            )
            return Image.fromarray(thresh)
    return Image.open(image_path).convert("L")


def _suggest_category(text: str) -> str:
    lower = text.lower()
    for cat, keywords in CATEGORY_KEYWORDS.items():
        if any(kw in lower for kw in keywords):
            return cat
    return "Other"


def _parse_receipt_text(raw_text: str) -> ExtractedReceiptData:
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
    merchant = lines[0][:120] if lines else None

    # Date extraction
    parsed_date: Optional[date] = None
    date_patterns = [
        r"(\d{4}[-/]\d{2}[-/]\d{2})",
        r"(\d{2}[-/]\d{2}[-/]\d{4})",
        r"(\d{2}[-/]\d{2}[-/]\d{2})",
    ]
    for pat in date_patterns:
        match = re.search(pat, raw_text)
        if match:
            cand = match.group(1).replace("/", "-")
            for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%m-%d-%Y", "%d-%m-%y"):
                try:
                    parsed_date = datetime.strptime(cand, fmt).date()
                    break
                except ValueError:
                    continue
            if parsed_date:
                break

    # Total and tax extraction
    total_amount: Optional[Decimal] = None
    tax_amount: Optional[Decimal] = None
    line_items: List[ReceiptLineItem] = []

    amount_re = re.compile(r"(\d{1,6}(?:[.,]\d{2}))")
    for ln in lines:
        low = ln.lower()
        nums = amount_re.findall(ln)
        if nums:
            try:
                val = Decimal(nums[-1].replace(",", "."))
            except InvalidOperation:
                continue
            if any(k in low for k in ("grand total", "total", "amount due", "net payable", "balance due")):
                if total_amount is None or val > total_amount:
                    total_amount = val
            elif any(k in low for k in ("tax", "gst", "cgst", "sgst", "vat")):
                tax_amount = (tax_amount or Decimal("0.00")) + val
            elif len(ln.split()) >= 2 and val > 0:
                name_part = re.sub(r"\d+[.,]\d{2}.*$", "", ln).strip(" -:")
                if name_part and len(name_part) >= 2:
                    line_items.append(
                        ReceiptLineItem(
                            name=name_part[:120],
                            quantity=Decimal("1"),
                            unit_price=val,
                            total_price=val,
                        )
                    )

    if total_amount is None:
        all_nums = []
        for m in amount_re.findall(raw_text):
            try:
                all_nums.append(Decimal(m.replace(",", ".")))
            except InvalidOperation:
                pass
        if all_nums:
            total_amount = max(all_nums)

    return ExtractedReceiptData(
        merchant=merchant,
        receipt_date=parsed_date,
        total_amount=total_amount,
        tax_amount=tax_amount,
        suggested_category=_suggest_category(raw_text),
        confidence_note="Extracted via local OCR heuristic parser. Please review before saving.",
        line_items=line_items[:25],
    )


async def _refine_with_llm(raw_text: str, fallback: ExtractedReceiptData) -> ExtractedReceiptData:
    if not settings.LLM_API_KEY or not settings.LLM_API_BASE:
        return fallback

    prompt = (
        "Extract receipt JSON with keys: merchant (string|null), receipt_date (YYYY-MM-DD|null), "
        "total_amount (number|null), tax_amount (number|null), suggested_category (one of Food, Groceries, "
        "Travel, Transport, Accommodation, Shopping, Entertainment, Utilities, Rent, Healthcare, Education, Other), "
        "line_items (array of {name, quantity, unit_price, total_price}). Return ONLY valid JSON.\n\n"
        f"OCR TEXT:\n{raw_text[:4000]}"
    )
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{settings.LLM_API_BASE.rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {settings.LLM_API_KEY}"},
                json={
                    "model": settings.LLM_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.1,
                },
            )
            resp.raise_for_status()
            content = resp.json()["choices"][0]["message"]["content"]
            json_match = re.search(r"\{.*\}", content, re.DOTALL)
            if not json_match:
                return fallback
            data = json.loads(json_match.group(0))
            validated = ExtractedReceiptData.model_validate({
                **data,
                "confidence_note": "Extracted via OCR + LLM refinement. Please verify all numbers.",
            })
            return validated
    except Exception as exc:
        logger.warning("LLM receipt refinement failed, using OCR fallback: %s", exc)
        return fallback


async def process_receipt_file(file_path: Path, content_type: str) -> Tuple[str, ExtractedReceiptData, str]:
    """
    Returns (raw_ocr_text, extracted_data, ocr_status)
    """
    if content_type == "application/pdf":
        fallback = ExtractedReceiptData(
            confidence_note="PDF uploaded. Automatic image OCR is unavailable for PDFs without poppler; please enter details manually.",
            suggested_category="Other",
        )
        return "", fallback, "fallback"

    if not HAS_PYTESSERACT:
        fallback = ExtractedReceiptData(
            confidence_note="pytesseract package not installed. Please review and enter receipt details manually.",
        )
        return "", fallback, "fallback"

    try:
        processed_img = _preprocess_image(file_path)
        raw_text = pytesseract.image_to_string(processed_img)
        parsed = _parse_receipt_text(raw_text)
        refined = await _refine_with_llm(raw_text, parsed)
        return raw_text, refined, "processed"
    except Exception as exc:
        logger.warning("Tesseract OCR unavailable or failed (%s); falling back to manual entry.", exc)
        fallback = ExtractedReceiptData(
            confidence_note="Tesseract OCR binary is not available on this host. Receipt image saved—please fill in the details manually.",
        )
        return "", fallback, "fallback"
