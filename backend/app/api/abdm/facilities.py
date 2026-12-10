"""Health Facility Registry (HFR) API endpoints."""
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.services.abdm.hfr import hfr_service
from app.services.abdm.models import HFRFacilityItem

router = APIRouter(
    prefix="/facilities",
    tags=["ABDM - Facility Registry"],
)


@router.get("/search", response_model=List[HFRFacilityItem])
def search_facilities(
    q: Optional[str] = Query(None, description="Search by facility name or ID"),
    type: Optional[str] = Query(None, description="Hospital, Clinic, Laboratory, Diagnostic Centre, Imaging Centre, Pharmacy"),
    state: Optional[str] = Query(None, description="State filter"),
    district: Optional[str] = Query(None, description="District filter"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Search registered health facilities across India via HFR registry abstraction."""
    return hfr_service.search_facilities(
        db,
        query=q,
        facility_type=type,
        state=state,
        district=district,
    )
