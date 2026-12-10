"""Healthcare Professionals Registry (HPR) API endpoints."""
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.services.abdm.hpr import hpr_service
from app.services.abdm.models import HPRProfessionalItem

router = APIRouter(
    prefix="/professionals",
    tags=["ABDM - Professionals Registry"],
)


@router.get("/search", response_model=List[HPRProfessionalItem])
def search_professionals(
    q: Optional[str] = Query(None, description="Search by clinician name or HPR ID"),
    system: Optional[str] = Query(None, description="Allopathy, Ayurveda, Dental, Homeopathy, Unani"),
    reg_no: Optional[str] = Query(None, description="Medical Council registration number"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Search verified healthcare professionals across registries via HPR abstraction."""
    return hpr_service.search_professionals(
        db,
        query=q,
        system_of_medicine=system,
        registration_number=reg_no,
    )
