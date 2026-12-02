from decimal import Decimal, ROUND_DOWN, ROUND_HALF_UP
from typing import Dict, List, Tuple
from fastapi import HTTPException, status
from app.schemas.expense import ExpenseItemInput, SplitParticipantInput

CENT = Decimal("0.01")


def _to_cents(amount: Decimal) -> int:
    return int((amount * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def _from_cents(cents: int) -> Decimal:
    return (Decimal(cents) / Decimal(100)).quantize(CENT)


def _distribute_remainder(base_cents: List[int], total_cents: int) -> List[Decimal]:
    diff = total_cents - sum(base_cents)
    step = 1 if diff > 0 else -1
    idx = 0
    n = len(base_cents)
    while diff != 0 and n > 0:
        base_cents[idx % n] += step
        diff -= step
        idx += 1
    return [_from_cents(c) for c in base_cents]


def calculate_splits(
    total_amount: Decimal,
    split_method: str,
    participants: List[SplitParticipantInput],
    items: List[ExpenseItemInput],
    payer_id: int,
) -> Tuple[List[Dict], List[Dict]]:
    """
    Calculate validated participant shares and normalized items.
    Guarantees sum(share_amount) == total_amount to the exact 0.01 unit.
    """
    total_cents = _to_cents(total_amount)
    if total_cents <= 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Expense amount must be greater than zero.",
        )

    # Personal expense fallback if no participants provided
    if not participants and split_method != "itemized":
        participants = [SplitParticipantInput(user_id=payer_id)]

    seen_users = set()
    for p in participants:
        if p.user_id in seen_users:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Duplicate participant user_id={p.user_id}.",
            )
        seen_users.add(p.user_id)

    computed_participants: List[Dict] = []
    normalized_items: List[Dict] = []

    if split_method == "equal":
        n = len(participants)
        base = total_cents // n
        cents_list = [base] * n
        shares = _distribute_remainder(cents_list, total_cents)
        pct = (Decimal("100") / Decimal(n)).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
        for p, share in zip(participants, shares):
            computed_participants.append({
                "user_id": p.user_id,
                "share_amount": share,
                "share_percentage": pct,
                "share_units": Decimal("1"),
            })

    elif split_method == "custom":
        if not participants:
            raise HTTPException(status_code=422, detail="Custom split requires participants.")
        cents_list = []
        for p in participants:
            if p.share_amount is None or p.share_amount < 0:
                raise HTTPException(status_code=422, detail="Each participant must have a non-negative share_amount.")
            cents_list.append(_to_cents(p.share_amount))
        if sum(cents_list) != total_cents:
            raise HTTPException(
                status_code=422,
                detail=f"Custom split amounts ({_from_cents(sum(cents_list))}) must equal total expense ({total_amount}).",
            )
        for p, c in zip(participants, cents_list):
            share = _from_cents(c)
            pct = ((share / total_amount) * Decimal("100")).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
            computed_participants.append({
                "user_id": p.user_id,
                "share_amount": share,
                "share_percentage": pct,
                "share_units": None,
            })

    elif split_method == "percentage":
        if not participants:
            raise HTTPException(status_code=422, detail="Percentage split requires participants.")
        pct_sum = Decimal("0")
        raw_cents = []
        for p in participants:
            if p.share_percentage is None or p.share_percentage < 0:
                raise HTTPException(status_code=422, detail="Each participant must have a non-negative share_percentage.")
            pct_sum += p.share_percentage
            exact = (total_amount * p.share_percentage / Decimal("100"))
            raw_cents.append(int((exact * 100).to_integral_value(rounding=ROUND_DOWN)))
        if abs(pct_sum - Decimal("100")) > Decimal("0.01"):
            raise HTTPException(
                status_code=422,
                detail=f"Percentages must sum to 100% (got {pct_sum}%).",
            )
        shares = _distribute_remainder(raw_cents, total_cents)
        for p, share in zip(participants, shares):
            computed_participants.append({
                "user_id": p.user_id,
                "share_amount": share,
                "share_percentage": p.share_percentage,
                "share_units": None,
            })

    elif split_method == "shares":
        if not participants:
            raise HTTPException(status_code=422, detail="Share-based split requires participants.")
        total_units = Decimal("0")
        for p in participants:
            if p.share_units is None or p.share_units <= 0:
                raise HTTPException(status_code=422, detail="Each participant must have share_units > 0.")
            total_units += p.share_units
        raw_cents = []
        for p in participants:
            exact = (total_amount * p.share_units / total_units)
            raw_cents.append(int((exact * 100).to_integral_value(rounding=ROUND_DOWN)))
        shares = _distribute_remainder(raw_cents, total_cents)
        for p, share in zip(participants, shares):
            pct = ((p.share_units / total_units) * Decimal("100")).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
            computed_participants.append({
                "user_id": p.user_id,
                "share_amount": share,
                "share_percentage": pct,
                "share_units": p.share_units,
            })

    elif split_method == "itemized":
        if not items:
            raise HTTPException(status_code=422, detail="Itemized split requires at least one bill item.")
        user_cents: Dict[int, int] = {}
        items_total_cents = 0
        for item in items:
            if not item.assigned_user_ids:
                raise HTTPException(status_code=422, detail=f"Item '{item.name}' must be assigned to at least one user.")
            line_amount = (item.unit_price * item.quantity) + item.tax - item.discount
            line_cents = _to_cents(line_amount)
            if line_cents < 0:
                raise HTTPException(status_code=422, detail=f"Item '{item.name}' net price cannot be negative.")
            items_total_cents += line_cents

            unique_assignees = list(dict.fromkeys(item.assigned_user_ids))
            n = len(unique_assignees)
            base = line_cents // n
            rem = line_cents - (base * n)
            for idx, uid in enumerate(unique_assignees):
                user_cents[uid] = user_cents.get(uid, 0) + base + (1 if idx < rem else 0)

            normalized_items.append({
                "name": item.name,
                "unit_price": item.unit_price,
                "quantity": item.quantity,
                "tax": item.tax,
                "discount": item.discount,
                "assigned_user_ids": unique_assignees,
            })

        if abs(items_total_cents - total_cents) > 1:
            raise HTTPException(
                status_code=422,
                detail=f"Sum of items ({_from_cents(items_total_cents)}) must match total expense ({total_amount}).",
            )
        # Adjust 1-cent rounding difference if items_total_cents differed by 1 cent
        if items_total_cents != total_cents and user_cents:
            first_uid = next(iter(user_cents))
            user_cents[first_uid] += (total_cents - items_total_cents)

        for uid, c in user_cents.items():
            share = _from_cents(c)
            pct = ((share / total_amount) * Decimal("100")).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
            computed_participants.append({
                "user_id": uid,
                "share_amount": share,
                "share_percentage": pct,
                "share_units": None,
            })
    else:
        raise HTTPException(status_code=422, detail=f"Unsupported split_method: {split_method}")

    return computed_participants, normalized_items
