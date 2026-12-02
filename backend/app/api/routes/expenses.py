import json
from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_user, require_group_member
from app.db.session import get_db
from app.models.expense import Expense, ExpenseItem, ExpenseParticipant
from app.models.group import GroupMember
from app.models.user import User
from app.schemas.expense import (
    ExpenseCreate,
    ExpenseItemOut,
    ExpenseOut,
    ExpenseParticipantOut,
    ExpenseUpdate,
    PaginatedExpensesOut,
)
from app.services.notification_service import create_notification, log_activity
from app.services.splitting_service import calculate_splits

router = APIRouter(prefix="/expenses", tags=["Expenses"])


def _serialize_expense(exp: Expense) -> ExpenseOut:
    return ExpenseOut(
        id=exp.id,
        group_id=exp.group_id,
        group_name=exp.group.name if exp.group else None,
        title=exp.title,
        description=exp.description,
        notes=exp.notes,
        category=exp.category,
        amount=exp.amount,
        currency=exp.currency,
        paid_by=exp.paid_by,
        payer_name=exp.payer.name if exp.payer else "Unknown",
        created_by=exp.created_by,
        split_method=exp.split_method,
        expense_date=exp.expense_date,
        receipt_id=exp.receipt_id,
        created_at=exp.created_at,
        updated_at=exp.updated_at,
        participants=[
            ExpenseParticipantOut(
                id=p.id,
                user_id=p.user_id,
                user_name=p.user.name if p.user else "User",
                user_email=p.user.email if p.user else "",
                share_amount=p.share_amount,
                share_percentage=p.share_percentage,
                share_units=p.share_units,
            )
            for p in exp.participants
        ],
        items=[
            ExpenseItemOut(
                id=it.id,
                name=it.name,
                unit_price=it.unit_price,
                quantity=it.quantity,
                tax=it.tax,
                discount=it.discount,
                assigned_user_ids=json.loads(it.assigned_user_ids_json or "[]"),
            )
            for it in exp.items
        ],
    )


def _load_expense_or_404(db: Session, expense_id: int, user_id: int) -> Expense:
    exp = (
        db.query(Expense)
        .options(
            joinedload(Expense.participants).joinedload(ExpenseParticipant.user),
            joinedload(Expense.items),
            joinedload(Expense.payer),
            joinedload(Expense.group),
        )
        .filter(Expense.id == expense_id)
        .first()
    )
    if not exp:
        raise HTTPException(status_code=404, detail="Expense not found.")
    if exp.group_id is not None:
        require_group_member(db, exp.group_id, user_id)
    elif exp.paid_by != user_id and exp.created_by != user_id:
        raise HTTPException(status_code=403, detail="You do not have access to this expense.")
    return exp


@router.get("", response_model=PaginatedExpensesOut)
def list_expenses(
    search: Optional[str] = None,
    group_id: Optional[int] = None,
    category: Optional[str] = None,
    paid_by: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    sort_by: str = Query(default="date_desc", pattern="^(date_desc|date_asc|amount_desc|amount_asc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    member_group_ids = [
        gm.group_id
        for gm in db.query(GroupMember.group_id).filter(GroupMember.user_id == current_user.id).all()
    ]

    q = db.query(Expense).options(
        joinedload(Expense.participants).joinedload(ExpenseParticipant.user),
        joinedload(Expense.items),
        joinedload(Expense.payer),
        joinedload(Expense.group),
    )

    if group_id is not None:
        if group_id not in member_group_ids:
            raise HTTPException(status_code=403, detail="You do not have access to this group.")
        q = q.filter(Expense.group_id == group_id)
    else:
        if member_group_ids:
            q = q.filter(
                (Expense.group_id.in_(member_group_ids))
                | ((Expense.group_id.is_(None)) & (Expense.paid_by == current_user.id))
            )
        else:
            q = q.filter((Expense.group_id.is_(None)) & (Expense.paid_by == current_user.id))

    if search:
        like_term = f"%{search.strip()}%"
        q = q.filter((Expense.title.ilike(like_term)) | (Expense.description.ilike(like_term)))
    if category:
        q = q.filter(Expense.category == category)
    if paid_by:
        q = q.filter(Expense.paid_by == paid_by)
    if start_date:
        q = q.filter(Expense.expense_date >= start_date)
    if end_date:
        q = q.filter(Expense.expense_date <= end_date)

    order_map = {
        "date_desc": (Expense.expense_date.desc(), Expense.id.desc()),
        "date_asc": (Expense.expense_date.asc(), Expense.id.asc()),
        "amount_desc": (Expense.amount.desc(), Expense.id.desc()),
        "amount_asc": (Expense.amount.asc(), Expense.id.asc()),
    }
    q = q.order_by(*order_map[sort_by])

    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()

    return PaginatedExpensesOut(
        items=[_serialize_expense(e) for e in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED)
def create_expense(
    payload: ExpenseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.group_id is not None:
        require_group_member(db, payload.group_id, current_user.id)
        group_member_ids = {
            gm.user_id
            for gm in db.query(GroupMember.user_id).filter(GroupMember.group_id == payload.group_id).all()
        }
        if payload.paid_by not in group_member_ids:
            raise HTTPException(status_code=422, detail="Payer must be a member of the group.")
        for p in payload.participants:
            if p.user_id not in group_member_ids:
                raise HTTPException(status_code=422, detail=f"Participant {p.user_id} is not a group member.")
    else:
        if payload.paid_by != current_user.id:
            raise HTTPException(status_code=403, detail="Personal expenses must be paid by you.")

    computed_parts, normalized_items = calculate_splits(
        total_amount=payload.amount,
        split_method=payload.split_method,
        participants=payload.participants,
        items=payload.items,
        payer_id=payload.paid_by,
    )

    exp = Expense(
        group_id=payload.group_id,
        title=payload.title.strip(),
        description=payload.description,
        notes=payload.notes,
        category=payload.category,
        amount=payload.amount,
        currency=payload.currency or current_user.currency,
        paid_by=payload.paid_by,
        created_by=current_user.id,
        split_method=payload.split_method,
        expense_date=payload.expense_date,
        receipt_id=payload.receipt_id,
    )
    db.add(exp)
    db.flush()

    for cp in computed_parts:
        db.add(
            ExpenseParticipant(
                expense_id=exp.id,
                user_id=cp["user_id"],
                share_amount=cp["share_amount"],
                share_percentage=cp["share_percentage"],
                share_units=cp["share_units"],
            )
        )
        if cp["user_id"] != current_user.id:
            create_notification(
                db,
                user_id=cp["user_id"],
                type="expense_added",
                title="New expense added",
                message=f"{current_user.name} added '{exp.title}' ({exp.currency} {exp.amount:.2f}).",
                entity_type="expense",
                entity_id=exp.id,
            )

    for it in normalized_items:
        db.add(
            ExpenseItem(
                expense_id=exp.id,
                name=it["name"],
                unit_price=it["unit_price"],
                quantity=it["quantity"],
                tax=it["tax"],
                discount=it["discount"],
                assigned_user_ids_json=json.dumps(it["assigned_user_ids"]),
            )
        )

    log_activity(db, current_user.id, "expense_added", f"Added expense '{exp.title}' ({exp.amount:.2f})", exp.group_id)
    db.commit()
    return _serialize_expense(_load_expense_or_404(db, exp.id, current_user.id))


@router.get("/{expense_id}", response_model=ExpenseOut)
def get_expense(
    expense_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exp = _load_expense_or_404(db, expense_id, current_user.id)
    return _serialize_expense(exp)


@router.patch("/{expense_id}", response_model=ExpenseOut)
def update_expense(
    expense_id: int,
    payload: ExpenseUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exp = _load_expense_or_404(db, expense_id, current_user.id)

    if payload.title is not None:
        exp.title = payload.title.strip()
    if payload.description is not None:
        exp.description = payload.description
    if payload.notes is not None:
        exp.notes = payload.notes
    if payload.category is not None:
        exp.category = payload.category
    if payload.amount is not None:
        exp.amount = payload.amount
    if payload.paid_by is not None:
        exp.paid_by = payload.paid_by
    if payload.split_method is not None:
        exp.split_method = payload.split_method
    if payload.expense_date is not None:
        exp.expense_date = payload.expense_date
    if payload.receipt_id is not None:
        exp.receipt_id = payload.receipt_id

    if payload.participants is not None or payload.items is not None or payload.amount is not None or payload.split_method is not None:
        from app.schemas.expense import ExpenseItemInput, SplitParticipantInput

        parts_in = payload.participants
        if parts_in is None:
            parts_in = [
                SplitParticipantInput(
                    user_id=p.user_id,
                    share_amount=p.share_amount,
                    share_percentage=p.share_percentage,
                    share_units=p.share_units,
                )
                for p in exp.participants
            ]
        items_in = payload.items
        if items_in is None:
            items_in = [
                ExpenseItemInput(
                    name=it.name,
                    unit_price=it.unit_price,
                    quantity=it.quantity,
                    tax=it.tax,
                    discount=it.discount,
                    assigned_user_ids=json.loads(it.assigned_user_ids_json or "[]"),
                )
                for it in exp.items
            ]

        computed_parts, normalized_items = calculate_splits(
            total_amount=exp.amount,
            split_method=exp.split_method,
            participants=parts_in,
            items=items_in,
            payer_id=exp.paid_by,
        )
        db.query(ExpenseParticipant).filter(ExpenseParticipant.expense_id == exp.id).delete()
        db.query(ExpenseItem).filter(ExpenseItem.expense_id == exp.id).delete()
        for cp in computed_parts:
            db.add(
                ExpenseParticipant(
                    expense_id=exp.id,
                    user_id=cp["user_id"],
                    share_amount=cp["share_amount"],
                    share_percentage=cp["share_percentage"],
                    share_units=cp["share_units"],
                )
            )
        for it in normalized_items:
            db.add(
                ExpenseItem(
                    expense_id=exp.id,
                    name=it["name"],
                    unit_price=it["unit_price"],
                    quantity=it["quantity"],
                    tax=it["tax"],
                    discount=it["discount"],
                    assigned_user_ids_json=json.dumps(it["assigned_user_ids"]),
                )
            )

    log_activity(db, current_user.id, "expense_updated", f"Updated expense '{exp.title}'", exp.group_id)
    db.commit()
    return _serialize_expense(_load_expense_or_404(db, exp.id, current_user.id))


@router.delete("/{expense_id}")
def delete_expense(
    expense_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exp = _load_expense_or_404(db, expense_id, current_user.id)
    log_activity(db, current_user.id, "expense_deleted", f"Deleted expense '{exp.title}'", exp.group_id)
    db.delete(exp)
    db.commit()
    return {"message": "Expense deleted successfully."}
