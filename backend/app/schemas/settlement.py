from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, Field


class MemberBalanceOut(BaseModel):
    user_id: int
    name: str
    email: str
    total_paid: Decimal
    total_share: Decimal
    net_balance: Decimal


class SuggestedTransferOut(BaseModel):
    from_user_id: int
    from_user_name: str
    to_user_id: int
    to_user_name: str
    amount: Decimal


class GroupBalancesOut(BaseModel):
    group_id: int
    group_name: str
    currency: str
    balances: List[MemberBalanceOut]
    suggested_settlements: List[SuggestedTransferOut]
    is_settled: bool


class SettlementCreate(BaseModel):
    group_id: int
    payer_id: int
    receiver_id: int
    amount: Decimal = Field(gt=0)
    currency: str = Field(default="INR", max_length=10)
    payment_method: str = Field(default="UPI", pattern="^(Cash|UPI|Bank Transfer|Other)$")
    notes: Optional[str] = Field(default=None, max_length=1000)


class SettlementUpdate(BaseModel):
    status: str = Field(pattern="^(pending|completed|cancelled)$")
    payment_method: Optional[str] = Field(default=None, pattern="^(Cash|UPI|Bank Transfer|Other)$")
    notes: Optional[str] = Field(default=None, max_length=1000)


class SettlementOut(BaseModel):
    id: int
    group_id: int
    group_name: str
    payer_id: int
    payer_name: str
    receiver_id: int
    receiver_name: str
    amount: Decimal
    currency: str
    status: str
    payment_method: str
    notes: Optional[str] = None
    created_by: int
    confirmed_by: Optional[int] = None
    settled_at: Optional[datetime] = None
    created_at: datetime
