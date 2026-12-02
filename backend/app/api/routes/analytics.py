from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.analytics import (
    AnalyticsOverviewOut,
    CategorySpendOut,
    GroupSpendOut,
    TrendPointOut,
)
from app.services.analytics_service import (
    get_category_breakdown,
    get_group_spending,
    get_overview,
    get_spending_trends,
)

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/overview", response_model=AnalyticsOverviewOut)
def analytics_overview(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return get_overview(db, current_user)


@router.get("/categories", response_model=List[CategorySpendOut])
def analytics_categories(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    group_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_category_breakdown(db, current_user, start_date, end_date, group_id)


@router.get("/trends", response_model=List[TrendPointOut])
def analytics_trends(
    granularity: str = Query(default="monthly", pattern="^(monthly|weekly)$"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    group_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_spending_trends(db, current_user, granularity, start_date, end_date, group_id)


@router.get("/groups", response_model=List[GroupSpendOut])
def analytics_groups(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return get_group_spending(db, current_user)
