from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal
from typing import List, Optional
from sqlalchemy.orm import Session, joinedload
from app.models.expense import Expense, ExpenseParticipant
from app.models.group import GroupMember
from app.models.settlement import Settlement
from app.models.user import User
from app.schemas.analytics import (
    AnalyticsOverviewOut,
    CategorySpendOut,
    GroupSpendOut,
    TrendPointOut,
)

CENT = Decimal("0.01")


def _user_accessible_expenses(
    db: Session,
    user_id: int,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    category: Optional[str] = None,
    group_id: Optional[int] = None,
) -> List[Expense]:
    member_group_ids = [
        gm.group_id
        for gm in db.query(GroupMember.group_id).filter(GroupMember.user_id == user_id).all()
    ]

    q = db.query(Expense).options(
        joinedload(Expense.participants),
        joinedload(Expense.group),
    )

    if group_id is not None:
        if group_id not in member_group_ids:
            return []
        q = q.filter(Expense.group_id == group_id)
    else:
        if member_group_ids:
            q = q.filter(
                (Expense.group_id.in_(member_group_ids))
                | ((Expense.group_id.is_(None)) & (Expense.paid_by == user_id))
            )
        else:
            q = q.filter((Expense.group_id.is_(None)) & (Expense.paid_by == user_id))

    if start_date:
        q = q.filter(Expense.expense_date >= start_date)
    if end_date:
        q = q.filter(Expense.expense_date <= end_date)
    if category:
        q = q.filter(Expense.category == category)

    return q.all()


def get_overview(db: Session, user: User) -> AnalyticsOverviewOut:
    today = date.today()
    month_start = today.replace(day=1)
    expenses = _user_accessible_expenses(db, user.id)

    total_this_month = Decimal("0.00")
    total_paid = Decimal("0.00")
    total_share = Decimal("0.00")
    personal_spending = Decimal("0.00")
    shared_spending = Decimal("0.00")
    cat_totals: dict[str, Decimal] = defaultdict(Decimal)

    for exp in expenses:
        user_part = next((p for p in exp.participants if p.user_id == user.id), None)
        user_share = Decimal(user_part.share_amount) if user_part else Decimal("0.00")
        is_personal = exp.group_id is None or len(exp.participants) <= 1

        if exp.paid_by == user.id:
            total_paid += Decimal(exp.amount)

        if user_part:
            total_share += user_share
            cat_totals[exp.category] += user_share
            if exp.expense_date >= month_start:
                total_this_month += user_share
            if is_personal:
                personal_spending += user_share
            else:
                shared_spending += user_share

    # Adjust for completed settlements
    completed_paid = (
        db.query(Settlement)
        .filter(Settlement.payer_id == user.id, Settlement.status == "completed")
        .all()
    )
    completed_received = (
        db.query(Settlement)
        .filter(Settlement.receiver_id == user.id, Settlement.status == "completed")
        .all()
    )
    settlement_adj = sum((Decimal(s.amount) for s in completed_paid), Decimal("0.00")) - sum(
        (Decimal(s.amount) for s in completed_received), Decimal("0.00")
    )

    net_balance = (total_paid - total_share + settlement_adj).quantize(CENT)
    owed_to_user = max(net_balance, Decimal("0.00"))
    user_owes = max(-net_balance, Decimal("0.00"))

    tx_count = len(expenses)
    avg_expense = (
        (personal_spending + shared_spending) / Decimal(tx_count)
        if tx_count > 0
        else Decimal("0.00")
    ).quantize(CENT)

    top_cat = max(cat_totals.items(), key=lambda x: x[1])[0] if cat_totals else "None"

    return AnalyticsOverviewOut(
        total_expenses_this_month=total_this_month.quantize(CENT),
        total_paid_by_user=total_paid.quantize(CENT),
        total_owed_to_user=owed_to_user,
        total_user_owes=user_owes,
        net_balance=net_balance,
        average_expense=avg_expense,
        total_transactions=tx_count,
        personal_spending=personal_spending.quantize(CENT),
        shared_spending=shared_spending.quantize(CENT),
        top_category=top_cat,
        currency=user.currency,
    )


def get_category_breakdown(
    db: Session,
    user: User,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    group_id: Optional[int] = None,
) -> List[CategorySpendOut]:
    expenses = _user_accessible_expenses(db, user.id, start_date, end_date, None, group_id)
    cat_amt: dict[str, Decimal] = defaultdict(Decimal)
    cat_cnt: dict[str, int] = defaultdict(int)

    for exp in expenses:
        user_part = next((p for p in exp.participants if p.user_id == user.id), None)
        share = Decimal(user_part.share_amount) if user_part else (Decimal(exp.amount) if exp.paid_by == user.id else Decimal("0.00"))
        if share > 0:
            cat_amt[exp.category] += share
            cat_cnt[exp.category] += 1

    grand_total = sum(cat_amt.values(), Decimal("0.00"))
    result = []
    for cat, amt in sorted(cat_amt.items(), key=lambda x: x[1], reverse=True):
        pct = float((amt / grand_total) * 100) if grand_total > 0 else 0.0
        result.append(
            CategorySpendOut(
                category=cat,
                amount=amt.quantize(CENT),
                count=cat_cnt[cat],
                percentage=round(pct, 1),
            )
        )
    return result


def get_spending_trends(
    db: Session,
    user: User,
    granularity: str = "monthly",
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    group_id: Optional[int] = None,
) -> List[TrendPointOut]:
    expenses = _user_accessible_expenses(db, user.id, start_date, end_date, None, group_id)
    buckets: dict[str, dict] = defaultdict(
        lambda: {"total": Decimal("0.00"), "personal": Decimal("0.00"), "shared": Decimal("0.00"), "count": 0}
    )

    for exp in expenses:
        user_part = next((p for p in exp.participants if p.user_id == user.id), None)
        share = Decimal(user_part.share_amount) if user_part else (Decimal(exp.amount) if exp.paid_by == user.id else Decimal("0.00"))
        if share <= 0:
            continue

        if granularity == "weekly":
            iso_year, iso_week, _ = exp.expense_date.isocalendar()
            key = f"{iso_year}-W{iso_week:02d}"
        else:
            key = exp.expense_date.strftime("%Y-%m")

        is_personal = exp.group_id is None or len(exp.participants) <= 1
        buckets[key]["total"] += share
        if is_personal:
            buckets[key]["personal"] += share
        else:
            buckets[key]["shared"] += share
        buckets[key]["count"] += 1

    return [
        TrendPointOut(
            period=k,
            total_spent=v["total"].quantize(CENT),
            personal_spent=v["personal"].quantize(CENT),
            shared_spent=v["shared"].quantize(CENT),
            transaction_count=v["count"],
        )
        for k, v in sorted(buckets.items())
    ]


def get_group_spending(db: Session, user: User) -> List[GroupSpendOut]:
    expenses = _user_accessible_expenses(db, user.id)
    groups_map: dict[int, dict] = {}
    for exp in expenses:
        if exp.group_id is None or exp.group is None:
            continue
        gid = exp.group_id
        if gid not in groups_map:
            groups_map[gid] = {
                "name": exp.group.name,
                "total": Decimal("0.00"),
                "your_share": Decimal("0.00"),
                "count": 0,
            }
        groups_map[gid]["total"] += Decimal(exp.amount)
        user_part = next((p for p in exp.participants if p.user_id == user.id), None)
        if user_part:
            groups_map[gid]["your_share"] += Decimal(user_part.share_amount)
        groups_map[gid]["count"] += 1

    return [
        GroupSpendOut(
            group_id=gid,
            group_name=d["name"],
            total_spent=d["total"].quantize(CENT),
            your_share=d["your_share"].quantize(CENT),
            transaction_count=d["count"],
        )
        for gid, d in sorted(groups_map.items(), key=lambda x: x[1]["total"], reverse=True)
    ]
