from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_user, require_group_member
from app.db.session import get_db
from app.models.group import GroupMember
from app.models.settlement import Settlement
from app.models.user import User
from app.schemas.settlement import SettlementCreate, SettlementOut, SettlementUpdate
from app.services.notification_service import create_notification, log_activity

router = APIRouter(prefix="/settlements", tags=["Settlements"])


def _serialize_settlement(st: Settlement) -> SettlementOut:
    return SettlementOut(
        id=st.id,
        group_id=st.group_id,
        group_name=st.group.name if st.group else "",
        payer_id=st.payer_id,
        payer_name=st.payer.name if st.payer else "User",
        receiver_id=st.receiver_id,
        receiver_name=st.receiver.name if st.receiver else "User",
        amount=st.amount,
        currency=st.currency,
        status=st.status,
        payment_method=st.payment_method,
        notes=st.notes,
        created_by=st.created_by,
        confirmed_by=st.confirmed_by,
        settled_at=st.settled_at,
        created_at=st.created_at,
    )


@router.get("/history", response_model=List[SettlementOut])
def list_settlement_history(
    group_id: Optional[int] = None,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    member_group_ids = [
        gm.group_id
        for gm in db.query(GroupMember.group_id).filter(GroupMember.user_id == current_user.id).all()
    ]
    if not member_group_ids:
        return []

    q = (
        db.query(Settlement)
        .options(
            joinedload(Settlement.group),
            joinedload(Settlement.payer),
            joinedload(Settlement.receiver),
        )
        .filter(Settlement.group_id.in_(member_group_ids))
    )
    if group_id is not None:
        if group_id not in member_group_ids:
            raise HTTPException(status_code=403, detail="You do not have access to this group.")
        q = q.filter(Settlement.group_id == group_id)
    if status_filter:
        q = q.filter(Settlement.status == status_filter)

    items = q.order_by(Settlement.created_at.desc()).all()
    return [_serialize_settlement(s) for s in items]


@router.post("", response_model=SettlementOut, status_code=status.HTTP_201_CREATED)
def create_settlement(
    payload: SettlementCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    group, _ = require_group_member(db, payload.group_id, current_user.id)
    if payload.payer_id == payload.receiver_id:
        raise HTTPException(status_code=422, detail="Payer and receiver cannot be the same user.")

    group_member_ids = {
        gm.user_id
        for gm in db.query(GroupMember.user_id).filter(GroupMember.group_id == payload.group_id).all()
    }
    if payload.payer_id not in group_member_ids or payload.receiver_id not in group_member_ids:
        raise HTTPException(status_code=422, detail="Both payer and receiver must belong to the group.")

    st = Settlement(
        group_id=payload.group_id,
        payer_id=payload.payer_id,
        receiver_id=payload.receiver_id,
        amount=payload.amount,
        currency=payload.currency or current_user.currency,
        status="pending",
        payment_method=payload.payment_method,
        notes=payload.notes,
        created_by=current_user.id,
    )
    db.add(st)
    db.flush()

    notify_target = payload.receiver_id if current_user.id == payload.payer_id else payload.payer_id
    create_notification(
        db,
        user_id=notify_target,
        type="settlement_recorded",
        title="Settlement recorded",
        message=f"{current_user.name} recorded a settlement of {st.currency} {st.amount:.2f} in '{group.name}'.",
        entity_type="settlement",
        entity_id=st.id,
    )
    log_activity(db, current_user.id, "settlement_recorded", f"Recorded settlement of {st.amount:.2f}", group.id)
    db.commit()

    st = (
        db.query(Settlement)
        .options(joinedload(Settlement.group), joinedload(Settlement.payer), joinedload(Settlement.receiver))
        .filter(Settlement.id == st.id)
        .first()
    )
    return _serialize_settlement(st)


@router.patch("/{settlement_id}", response_model=SettlementOut)
def update_settlement(
    settlement_id: int,
    payload: SettlementUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    st = (
        db.query(Settlement)
        .options(joinedload(Settlement.group), joinedload(Settlement.payer), joinedload(Settlement.receiver))
        .filter(Settlement.id == settlement_id)
        .first()
    )
    if not st:
        raise HTTPException(status_code=404, detail="Settlement not found.")
    require_group_member(db, st.group_id, current_user.id)

    if current_user.id not in (st.payer_id, st.receiver_id, st.created_by):
        raise HTTPException(status_code=403, detail="Only involved parties can update this settlement.")

    st.status = payload.status
    if payload.payment_method is not None:
        st.payment_method = payload.payment_method
    if payload.notes is not None:
        st.notes = payload.notes

    if payload.status == "completed":
        st.confirmed_by = current_user.id
        st.settled_at = datetime.now(timezone.utc)
        other_id = st.payer_id if current_user.id == st.receiver_id else st.receiver_id
        create_notification(
            db,
            user_id=other_id,
            type="settlement_confirmed",
            title="Settlement confirmed",
            message=f"{current_user.name} confirmed settlement of {st.currency} {st.amount:.2f}.",
            entity_type="settlement",
            entity_id=st.id,
        )
    elif payload.status == "cancelled":
        st.settled_at = None

    log_activity(db, current_user.id, f"settlement_{payload.status}", f"Marked settlement #{st.id} as {payload.status}", st.group_id)
    db.commit()
    db.refresh(st)
    return _serialize_settlement(st)
