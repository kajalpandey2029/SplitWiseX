import secrets
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_user, require_group_member
from app.db.session import get_db
from app.models.expense import Expense
from app.models.group import Group, GroupMember
from app.models.user import User
from app.schemas.group import (
    AddMemberRequest,
    GroupCreate,
    GroupMemberOut,
    GroupOut,
    GroupUpdate,
    JoinByInviteRequest,
)
from app.schemas.settlement import GroupBalancesOut
from app.services.debt_service import compute_group_balances
from app.services.notification_service import create_notification, log_activity

router = APIRouter(prefix="/groups", tags=["Groups"])


def _serialize_group(db: Session, group: Group, user_id: int) -> GroupOut:
    balances_info = compute_group_balances(db, group)
    your_bal = next((float(b.net_balance) for b in balances_info.balances if b.user_id == user_id), 0.0)
    total_exp = sum(float(e.amount) for e in group.expenses)
    members_out = [
        GroupMemberOut(
            id=m.id,
            user_id=m.user_id,
            name=m.user.name,
            email=m.user.email,
            avatar_url=m.user.avatar_url,
            role=m.role,
            joined_at=m.joined_at,
        )
        for m in group.members
    ]
    return GroupOut(
        id=group.id,
        name=group.name,
        description=group.description,
        category=group.category,
        avatar_url=group.avatar_url,
        invite_code=group.invite_code,
        created_by=group.created_by,
        created_at=group.created_at,
        member_count=len(members_out),
        total_expenses=round(total_exp, 2),
        your_balance=round(your_bal, 2),
        members=members_out,
    )


@router.get("", response_model=List[GroupOut])
def list_groups(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    group_ids = [
        gm.group_id
        for gm in db.query(GroupMember.group_id).filter(GroupMember.user_id == current_user.id).all()
    ]
    if not group_ids:
        return []
    groups = (
        db.query(Group)
        .options(joinedload(Group.members).joinedload(GroupMember.user), joinedload(Group.expenses))
        .filter(Group.id.in_(group_ids))
        .order_by(Group.updated_at.desc())
        .all()
    )
    return [_serialize_group(db, g, current_user.id) for g in groups]


@router.post("", response_model=GroupOut, status_code=status.HTTP_201_CREATED)
def create_group(
    payload: GroupCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    invite_code = secrets.token_urlsafe(6).upper()[:8]
    group = Group(
        name=payload.name.strip(),
        description=payload.description,
        category=payload.category,
        avatar_url=payload.avatar_url,
        invite_code=invite_code,
        created_by=current_user.id,
    )
    db.add(group)
    db.flush()

    member = GroupMember(group_id=group.id, user_id=current_user.id, role="admin")
    db.add(member)
    log_activity(db, current_user.id, "group_created", f"Created group '{group.name}'", group.id)
    db.commit()

    group = (
        db.query(Group)
        .options(joinedload(Group.members).joinedload(GroupMember.user), joinedload(Group.expenses))
        .filter(Group.id == group.id)
        .first()
    )
    return _serialize_group(db, group, current_user.id)


@router.post("/join", response_model=GroupOut)
def join_group(
    payload: JoinByInviteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    group = db.query(Group).filter(Group.invite_code == payload.invite_code.strip().upper()).first()
    if not group:
        raise HTTPException(status_code=404, detail="Invalid invitation code.")
    existing = (
        db.query(GroupMember)
        .filter(GroupMember.group_id == group.id, GroupMember.user_id == current_user.id)
        .first()
    )
    if not existing:
        db.add(GroupMember(group_id=group.id, user_id=current_user.id, role="member"))
        log_activity(db, current_user.id, "member_joined", f"{current_user.name} joined '{group.name}'", group.id)
        db.commit()

    group = (
        db.query(Group)
        .options(joinedload(Group.members).joinedload(GroupMember.user), joinedload(Group.expenses))
        .filter(Group.id == group.id)
        .first()
    )
    return _serialize_group(db, group, current_user.id)


@router.get("/{group_id}", response_model=GroupOut)
def get_group(
    group_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_group_member(db, group_id, current_user.id)
    group = (
        db.query(Group)
        .options(joinedload(Group.members).joinedload(GroupMember.user), joinedload(Group.expenses))
        .filter(Group.id == group_id)
        .first()
    )
    return _serialize_group(db, group, current_user.id)


@router.patch("/{group_id}", response_model=GroupOut)
def update_group(
    group_id: int,
    payload: GroupUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    group, membership = require_group_member(db, group_id, current_user.id)
    if membership.role != "admin" and group.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Only group admins can edit group details.")
    if payload.name is not None:
        group.name = payload.name.strip()
    if payload.description is not None:
        group.description = payload.description
    if payload.category is not None:
        group.category = payload.category
    if payload.avatar_url is not None:
        group.avatar_url = payload.avatar_url
    db.commit()
    group = (
        db.query(Group)
        .options(joinedload(Group.members).joinedload(GroupMember.user), joinedload(Group.expenses))
        .filter(Group.id == group_id)
        .first()
    )
    return _serialize_group(db, group, current_user.id)


@router.delete("/{group_id}")
def delete_group(
    group_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    group, membership = require_group_member(db, group_id, current_user.id)
    if membership.role != "admin" and group.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Only group admins can delete the group.")
    db.delete(group)
    db.commit()
    return {"message": "Group deleted successfully."}


@router.post("/{group_id}/members", response_model=GroupOut)
def add_member(
    group_id: int,
    payload: AddMemberRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    group, _ = require_group_member(db, group_id, current_user.id)
    target_user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not target_user:
        raise HTTPException(
            status_code=404,
            detail="No SplitWiseX user found with that email. Share your invite code so they can register and join.",
        )
    existing = (
        db.query(GroupMember)
        .filter(GroupMember.group_id == group_id, GroupMember.user_id == target_user.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail="User is already a member of this group.")

    db.add(GroupMember(group_id=group_id, user_id=target_user.id, role=payload.role))
    create_notification(
        db,
        user_id=target_user.id,
        type="member_added",
        title="Added to group",
        message=f"{current_user.name} added you to '{group.name}'.",
        entity_type="group",
        entity_id=group.id,
    )
    log_activity(db, current_user.id, "member_added", f"Added {target_user.name} to '{group.name}'", group.id)
    db.commit()

    group = (
        db.query(Group)
        .options(joinedload(Group.members).joinedload(GroupMember.user), joinedload(Group.expenses))
        .filter(Group.id == group_id)
        .first()
    )
    return _serialize_group(db, group, current_user.id)


@router.delete("/{group_id}/members/{user_id}", response_model=GroupOut)
def remove_member(
    group_id: int,
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    group, membership = require_group_member(db, group_id, current_user.id)
    if user_id != current_user.id and membership.role != "admin" and group.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Only admins can remove other members.")
    if user_id == group.created_by:
        raise HTTPException(status_code=400, detail="The group creator cannot be removed.")

    target = (
        db.query(GroupMember)
        .filter(GroupMember.group_id == group_id, GroupMember.user_id == user_id)
        .first()
    )
    if not target:
        raise HTTPException(status_code=404, detail="Member not found in this group.")
    db.delete(target)
    db.commit()

    group = (
        db.query(Group)
        .options(joinedload(Group.members).joinedload(GroupMember.user), joinedload(Group.expenses))
        .filter(Group.id == group_id)
        .first()
    )
    return _serialize_group(db, group, current_user.id)


@router.get("/{group_id}/balances", response_model=GroupBalancesOut)
def get_group_balances(
    group_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    group, _ = require_group_member(db, group_id, current_user.id)
    return compute_group_balances(db, group)
