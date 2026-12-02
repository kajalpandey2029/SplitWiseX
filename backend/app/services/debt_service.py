from decimal import Decimal
from typing import Dict, List
from sqlalchemy.orm import Session, joinedload
from app.models.expense import Expense
from app.models.group import Group, GroupMember
from app.models.settlement import Settlement
from app.schemas.settlement import GroupBalancesOut, MemberBalanceOut, SuggestedTransferOut

CENT = Decimal("0.01")


def compute_group_balances(db: Session, group: Group) -> GroupBalancesOut:
    """
    Calculate each member's total paid, total share, and net balance.
    Completed settlements adjust net balances (payer's balance increases, receiver's decreases).
    Uses a greedy creditor-debtor matching algorithm to suggest simplified settlements.
    Note: Greedy matching reduces transaction count significantly vs pairwise settling,
    though it is not guaranteed to be globally optimal for all arbitrary graph topologies.
    """
    members = (
        db.query(GroupMember)
        .options(joinedload(GroupMember.user))
        .filter(GroupMember.group_id == group.id)
        .all()
    )

    paid_map: Dict[int, Decimal] = {m.user_id: Decimal("0.00") for m in members}
    share_map: Dict[int, Decimal] = {m.user_id: Decimal("0.00") for m in members}
    settled_adj: Dict[int, Decimal] = {m.user_id: Decimal("0.00") for m in members}
    name_map: Dict[int, str] = {m.user_id: m.user.name for m in members}
    email_map: Dict[int, str] = {m.user_id: m.user.email for m in members}

    expenses = (
        db.query(Expense)
        .options(joinedload(Expense.participants))
        .filter(Expense.group_id == group.id)
        .all()
    )

    for exp in expenses:
        if exp.paid_by in paid_map:
            paid_map[exp.paid_by] += Decimal(exp.amount)
        for p in exp.participants:
            if p.user_id in share_map:
                share_map[p.user_id] += Decimal(p.share_amount)

    completed_settlements = (
        db.query(Settlement)
        .filter(Settlement.group_id == group.id, Settlement.status == "completed")
        .all()
    )
    for st in completed_settlements:
        if st.payer_id in settled_adj:
            settled_adj[st.payer_id] += Decimal(st.amount)
        if st.receiver_id in settled_adj:
            settled_adj[st.receiver_id] -= Decimal(st.amount)

    member_balances: List[MemberBalanceOut] = []
    creditors: List[List] = []  # [user_id, amount_cents]
    debtors: List[List] = []    # [user_id, amount_cents]

    for uid in paid_map:
        paid = paid_map[uid].quantize(CENT)
        share = share_map[uid].quantize(CENT)
        net = (paid - share + settled_adj[uid]).quantize(CENT)
        member_balances.append(
            MemberBalanceOut(
                user_id=uid,
                name=name_map[uid],
                email=email_map[uid],
                total_paid=paid,
                total_share=share,
                net_balance=net,
            )
        )
        cents = int((net * 100).to_integral_value())
        if cents > 0:
            creditors.append([uid, cents])
        elif cents < 0:
            debtors.append([uid, -cents])

    # Greedy matching: largest debtor with largest creditor
    suggested: List[SuggestedTransferOut] = []
    creditors.sort(key=lambda x: x[1], reverse=True)
    debtors.sort(key=lambda x: x[1], reverse=True)

    i, j = 0, 0
    while i < len(debtors) and j < len(creditors):
        d_uid, d_amt = debtors[i]
        c_uid, c_amt = creditors[j]
        transfer_cents = min(d_amt, c_amt)
        if transfer_cents > 0:
            suggested.append(
                SuggestedTransferOut(
                    from_user_id=d_uid,
                    from_user_name=name_map[d_uid],
                    to_user_id=c_uid,
                    to_user_name=name_map[c_uid],
                    amount=(Decimal(transfer_cents) / Decimal(100)).quantize(CENT),
                )
            )
        debtors[i][1] -= transfer_cents
        creditors[j][1] -= transfer_cents
        if debtors[i][1] == 0:
            i += 1
        if creditors[j][1] == 0:
            j += 1

    is_settled = len(suggested) == 0
    return GroupBalancesOut(
        group_id=group.id,
        group_name=group.name,
        currency="INR",
        balances=member_balances,
        suggested_settlements=suggested,
        is_settled=is_settled,
    )
