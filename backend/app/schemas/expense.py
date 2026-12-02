from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, Field


EXPENSE_CATEGORIES = (
    "Food",
    "Groceries",
    "Travel",
    "Transport",
    "Accommodation",
    "Shopping",
    "Entertainment",
    "Utilities",
    "Rent",
    "Healthcare",
    "Education",
    "Other",
)

SPLIT_METHODS = ("equal", "custom", "percentage", "shares", "itemized")


class SplitParticipantInput(BaseModel):
    user_id: int
    share_amount: Optional[Decimal] = None
    share_percentage: Optional[Decimal] = None
    share_units: Optional[Decimal] = None


class ExpenseItemInput(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    unit_price: Decimal = Field(ge=0)
    quantity: Decimal = Field(default=Decimal("1"), gt=0)
    tax: Decimal = Field(default=Decimal("0.00"), ge=0)
    discount: Decimal = Field(default=Decimal("0.00"), ge=0)
    assigned_user_ids: List[int] = Field(min_length=1)


class ExpenseCreate(BaseModel):
    group_id: Optional[int] = None
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)
    category: str = Field(default="Other")
    amount: Decimal = Field(gt=0)
    currency: str = Field(default="INR", max_length=10)
    paid_by: int
    split_method: str = Field(default="equal", pattern="^(equal|custom|percentage|shares|itemized)$")
    expense_date: date
    receipt_id: Optional[int] = None
    participants: List[SplitParticipantInput] = []
    items: List[ExpenseItemInput] = []


class ExpenseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[str] = None
    amount: Optional[Decimal] = Field(default=None, gt=0)
    paid_by: Optional[int] = None
    split_method: Optional[str] = Field(default=None, pattern="^(equal|custom|percentage|shares|itemized)$")
    expense_date: Optional[date] = None
    receipt_id: Optional[int] = None
    participants: Optional[List[SplitParticipantInput]] = None
    items: Optional[List[ExpenseItemInput]] = None


class ExpenseParticipantOut(BaseModel):
    id: int
    user_id: int
    user_name: str
    user_email: str
    share_amount: Decimal
    share_percentage: Optional[Decimal] = None
    share_units: Optional[Decimal] = None


class ExpenseItemOut(BaseModel):
    id: int
    name: str
    unit_price: Decimal
    quantity: Decimal
    tax: Decimal
    discount: Decimal
    assigned_user_ids: List[int]


class ExpenseOut(BaseModel):
    id: int
    group_id: Optional[int] = None
    group_name: Optional[str] = None
    title: str
    description: Optional[str] = None
    notes: Optional[str] = None
    category: str
    amount: Decimal
    currency: str
    paid_by: int
    payer_name: str
    created_by: int
    split_method: str
    expense_date: date
    receipt_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    participants: List[ExpenseParticipantOut] = []
    items: List[ExpenseItemOut] = []


class PaginatedExpensesOut(BaseModel):
    items: List[ExpenseOut]
    total: int
    page: int
    page_size: int
