from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel


class ReceiptLineItem(BaseModel):
    name: str
    quantity: Decimal = Decimal("1")
    unit_price: Decimal
    total_price: Decimal


class ExtractedReceiptData(BaseModel):
    merchant: Optional[str] = None
    receipt_date: Optional[date] = None
    total_amount: Optional[Decimal] = None
    tax_amount: Optional[Decimal] = None
    suggested_category: str = "Other"
    confidence_note: str = ""
    line_items: List[ReceiptLineItem] = []


class ReceiptOut(BaseModel):
    id: int
    user_id: int
    original_filename: str
    content_type: str
    file_size: int
    raw_ocr_text: Optional[str] = None
    extracted_data: Optional[ExtractedReceiptData] = None
    ocr_status: str
    created_at: datetime
