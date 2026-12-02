from decimal import Decimal
from typing import List
from pydantic import BaseModel


class CategorySpendOut(BaseModel):
    category: str
    amount: Decimal
    count: int
    percentage: float


class TrendPointOut(BaseModel):
    period: str
    total_spent: Decimal
    personal_spent: Decimal
    shared_spent: Decimal
    transaction_count: int


class GroupSpendOut(BaseModel):
    group_id: int
    group_name: str
    total_spent: Decimal
    your_share: Decimal
    transaction_count: int


class AnalyticsOverviewOut(BaseModel):
    total_expenses_this_month: Decimal
    total_paid_by_user: Decimal
    total_owed_to_user: Decimal
    total_user_owes: Decimal
    net_balance: Decimal
    average_expense: Decimal
    total_transactions: int
    personal_spending: Decimal
    shared_spending: Decimal
    top_category: str
    currency: str


class NotificationOut(BaseModel):
    id: int
    type: str
    title: str
    message: str
    entity_type: str | None = None
    entity_id: int | None = None
    is_read: bool
    created_at: str
