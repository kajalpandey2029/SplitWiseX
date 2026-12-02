from sqlalchemy.orm import Session
from app.models.notification import ActivityLog, Notification


def create_notification(
    db: Session,
    user_id: int,
    type: str,
    title: str,
    message: str,
    entity_type: str | None = None,
    entity_id: int | None = None,
) -> Notification:
    notif = Notification(
        user_id=user_id,
        type=type,
        title=title,
        message=message,
        entity_type=entity_type,
        entity_id=entity_id,
    )
    db.add(notif)
    return notif


def log_activity(
    db: Session,
    user_id: int,
    action: str,
    summary: str,
    group_id: int | None = None,
) -> ActivityLog:
    entry = ActivityLog(
        user_id=user_id,
        group_id=group_id,
        action=action,
        summary=summary,
    )
    db.add(entry)
    return entry
