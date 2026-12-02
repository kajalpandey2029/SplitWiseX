from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.expense import Expense
from app.models.group import GroupMember
from app.models.settlement import Settlement
from app.models.user import User
from app.services.analytics_service import _user_accessible_expenses
from app.services.export_service import (
    generate_expenses_csv,
    generate_expenses_pdf,
    generate_settlements_csv,
)

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/expenses")
def export_expenses_report(
    format: str = Query(default="csv", pattern="^(csv|pdf)$"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    category: Optional[str] = None,
    group_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    expenses = _user_accessible_expenses(db, current_user.id, start_date, end_date, category, group_id)
    expenses.sort(key=lambda e: e.expense_date, reverse=True)

    if format == "pdf":
        pdf_bytes = generate_expenses_pdf(expenses, current_user.name)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": 'attachment; filename="splitwisex-expenses.pdf"'},
        )

    csv_text = generate_expenses_csv(expenses)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="splitwisex-expenses.csv"'},
    )


@router.get("/settlements")
def export_settlements_report(
    group_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    member_group_ids = [
        gm.group_id
        for gm in db.query(GroupMember.group_id).filter(GroupMember.user_id == current_user.id).all()
    ]
    if not member_group_ids:
        settlements = []
    else:
        q = (
            db.query(Settlement)
            .options(joinedload(Settlement.group), joinedload(Settlement.payer), joinedload(Settlement.receiver))
            .filter(Settlement.group_id.in_(member_group_ids))
        )
        if group_id is not None and group_id in member_group_ids:
            q = q.filter(Settlement.group_id == group_id)
        settlements = q.order_by(Settlement.created_at.desc()).all()

    csv_text = generate_settlements_csv(settlements)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="splitwisex-settlements.csv"'},
    )
