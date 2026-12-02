from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field


GROUP_CATEGORIES = ("Trip", "Roommates", "Hostel", "Family", "Friends", "Event", "Other")


class GroupCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: str = Field(default="Other")
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class GroupUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Optional[str] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class AddMemberRequest(BaseModel):
    email: EmailStr
    role: str = Field(default="member", pattern="^(admin|member)$")


class JoinByInviteRequest(BaseModel):
    invite_code: str = Field(min_length=4, max_length=64)


class GroupMemberOut(BaseModel):
    id: int
    user_id: int
    name: str
    email: str
    avatar_url: Optional[str] = None
    role: str
    joined_at: datetime


class GroupOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    category: str
    avatar_url: Optional[str] = None
    invite_code: str
    created_by: int
    created_at: datetime
    member_count: int = 0
    total_expenses: float = 0.0
    your_balance: float = 0.0
    members: List[GroupMemberOut] = []
