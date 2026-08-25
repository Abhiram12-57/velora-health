from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.notification import NotificationListResponse, NotificationResponse
from app.services.notification_service import (
    list_notifications,
    mark_all_notifications_read,
    mark_notification_read,
    unread_count,
)

router = APIRouter(tags=["Notifications"])


@router.get("/notifications", response_model=NotificationListResponse)
def read_notifications(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return NotificationListResponse(
        notifications=list_notifications(db, current_user),
        unread_count=unread_count(db, current_user),
    )


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def read_notification(notification_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return mark_notification_read(db, current_user, notification_id)


@router.patch("/notifications/read-all", status_code=status.HTTP_204_NO_CONTENT)
def read_all_notifications(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    mark_all_notifications_read(db, current_user)
