import json
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.core.config import settings
from app.db.session import get_db
from app.models.receipt import Receipt
from app.models.user import User
from app.schemas.receipt import ExtractedReceiptData, ReceiptOut
from app.services.notification_service import create_notification
from app.services.ocr_service import process_receipt_file

router = APIRouter(prefix="/receipts", tags=["Receipts"])

ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "application/pdf": ".pdf",
}


def _serialize_receipt(rec: Receipt) -> ReceiptOut:
    extracted = None
    if rec.extracted_json:
        try:
            extracted = ExtractedReceiptData.model_validate(json.loads(rec.extracted_json))
        except Exception:
            extracted = None
    return ReceiptOut(
        id=rec.id,
        user_id=rec.user_id,
        original_filename=rec.original_filename,
        content_type=rec.content_type,
        file_size=rec.file_size,
        raw_ocr_text=rec.raw_ocr_text,
        extracted_data=extracted,
        ocr_status=rec.ocr_status,
        created_at=rec.created_at,
    )


@router.post("/upload", response_model=ReceiptOut, status_code=status.HTTP_201_CREATED)
async def upload_receipt(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Unsupported file type. Upload JPEG, PNG, WEBP, or PDF.",
        )

    data = await file.read()
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(data) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )

    ext = ALLOWED_TYPES[file.content_type]
    stored_name = f"{current_user.id}_{uuid.uuid4().hex}{ext}"
    dest: Path = settings.upload_path / stored_name
    dest.write_bytes(data)

    rec = Receipt(
        user_id=current_user.id,
        original_filename=(file.filename or "receipt")[:255],
        stored_filename=stored_name,
        content_type=file.content_type,
        file_size=len(data),
        ocr_status="uploaded",
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return _serialize_receipt(rec)


@router.post("/{receipt_id}/process", response_model=ReceiptOut)
async def process_receipt(
    receipt_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rec = db.query(Receipt).filter(Receipt.id == receipt_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Receipt not found.")
    if rec.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You do not have access to this receipt.")

    file_path = settings.upload_path / rec.stored_filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Receipt file not found on storage.")

    raw_text, extracted_data, ocr_status = await process_receipt_file(file_path, rec.content_type)
    rec.raw_ocr_text = raw_text
    rec.extracted_json = extracted_data.model_dump_json()
    rec.ocr_status = ocr_status

    create_notification(
        db,
        user_id=current_user.id,
        type="receipt_processed",
        title="Receipt processed",
        message=f"Receipt '{rec.original_filename}' is ready for review ({ocr_status}).",
        entity_type="receipt",
        entity_id=rec.id,
    )
    db.commit()
    db.refresh(rec)
    return _serialize_receipt(rec)


@router.get("/{receipt_id}", response_model=ReceiptOut)
def get_receipt(
    receipt_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rec = db.query(Receipt).filter(Receipt.id == receipt_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Receipt not found.")
    if rec.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You do not have access to this receipt.")
    return _serialize_receipt(rec)


@router.get("/{receipt_id}/file")
def get_receipt_file(
    receipt_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rec = db.query(Receipt).filter(Receipt.id == receipt_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Receipt not found.")
    if rec.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You do not have access to this receipt.")
    file_path = settings.upload_path / rec.stored_filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(file_path, media_type=rec.content_type, filename=rec.original_filename)
