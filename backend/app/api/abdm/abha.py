"""ABHA API endpoints."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.crud.patient import get_patient_by_user
from app.db.database import get_db
from app.models.user import User, UserRole
from app.services.abdm.abha import abha_service
from app.services.abdm.exceptions import ABDMClientError, ABDMException
from app.services.abdm.models import (
    AbhaInitRequest,
    AbhaInitResponse,
    AbhaStatusResponse,
    AbhaVerifyRequest,
    AbhaVerifyResponse,
)

router = APIRouter(
    prefix="/abha",
    tags=["ABDM - ABHA"],
)


def _resolve_patient_id(db: Session, current_user: User) -> int:
    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient profile not found. Please complete your patient profile first.",
            )
        return patient.id
    # If admin or doctor viewing, resolve first patient or return error
    patient = db.query(User).filter(User.role == UserRole.PATIENT).first()
    if patient and patient.patient_profile:
        return patient.patient_profile.id
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Patient profile required")


@router.get("/status", response_model=AbhaStatusResponse)
def get_abha_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve ABHA linkage status for the current patient."""
    patient_id = _resolve_patient_id(db, current_user)
    return abha_service.get_status(db, patient_id)


@router.post("/init", response_model=AbhaInitResponse)
def initiate_abha_link(
    payload: AbhaInitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Initiate ABHA verification or linking OTP."""
    patient_id = _resolve_patient_id(db, current_user)
    try:
        return abha_service.initiate_link(db, patient_id, payload.auth_method, payload.value)
    except ABDMException as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)


@router.post("/verify", response_model=AbhaVerifyResponse)
def verify_abha_link(
    payload: AbhaVerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Verify OTP and establish connection to patient profile."""
    patient_id = _resolve_patient_id(db, current_user)
    try:
        return abha_service.verify_and_link(
            db,
            patient_id,
            payload.transaction_id,
            payload.otp,
            payload.abha_address_preference,
        )
    except ABDMException as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)


@router.post("/unlink")
def unlink_abha(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Disconnect ABHA from patient profile."""
    patient_id = _resolve_patient_id(db, current_user)
    abha_service.unlink(db, patient_id)
    return {"message": "ABHA disconnected successfully."}
