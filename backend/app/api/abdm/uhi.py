"""Unified Health Interface (UHI) API endpoints."""
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.services.abdm.models import UHIAppointmentBookRequest, UHIServiceItem
from app.services.abdm.uhi import uhi_adapter

router = APIRouter(
    prefix="/uhi",
    tags=["ABDM - UHI Network"],
)


@router.get("/services", response_model=List[UHIServiceItem])
def discover_uhi_services(
    specialty: Optional[str] = Query(None),
    facility_type: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Discover interoperable healthcare services via UHI network adapter."""
    return uhi_adapter.discover_services(db, specialty=specialty, facility_type=facility_type)


@router.post("/appointment/book")
def book_uhi_appointment(
    payload: UHIAppointmentBookRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Book interoperable appointment through UHI protocol adapter."""
    return uhi_adapter.book_appointment(
        db,
        service_id=payload.service_id,
        slot_id=payload.slot_id,
        patient_abha_address=payload.patient_abha_address,
        reason=payload.reason,
    )
