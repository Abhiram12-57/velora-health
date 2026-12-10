"""ABDM Health Records & Unified Timeline API endpoints."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.crud.patient import get_patient_by_user
from app.db.database import get_db
from app.models.user import User, UserRole
from app.services.abdm.health_records import health_records_service
from app.services.abdm.models import ExternalRecordItem, UnifiedTimelineItem

router = APIRouter(
    prefix="/records",
    tags=["ABDM - Records & Timeline"],
)


def _resolve_patient_id(db: Session, current_user: User) -> int:
    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient profile not found.",
            )
        return patient.id
    patient = db.query(User).filter(User.role == UserRole.PATIENT).first()
    if patient and patient.patient_profile:
        return patient.patient_profile.id
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Patient profile required")


@router.get("/unified-timeline", response_model=List[UnifiedTimelineItem])
def get_unified_timeline(
    source: Optional[str] = Query(None, description="'ALL', 'VELORA', or 'ABDM'"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve Unified Health Timeline merging native Velora records and ABDM external records."""
    patient_id = _resolve_patient_id(db, current_user)
    return health_records_service.get_unified_timeline(db, patient_id, source_filter=source)


@router.get("/external", response_model=List[ExternalRecordItem])
def list_external_records(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List external health records linked via ABDM consent with complete provenance."""
    patient_id = _resolve_patient_id(db, current_user)
    return health_records_service.list_external_records(db, patient_id)
