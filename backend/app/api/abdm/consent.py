"""Consent Management API endpoints."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.crud.patient import get_patient_by_user
from app.db.database import get_db
from app.models.user import User, UserRole
from app.services.abdm.consent import consent_service
from app.services.abdm.exceptions import ABDMException
from app.services.abdm.models import (
    ConsentDenyRequest,
    ConsentGrantRequest,
    ConsentRequestItem,
)

router = APIRouter(
    prefix="/consent",
    tags=["ABDM - Consent Management"],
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


@router.get("/requests", response_model=List[ConsentRequestItem])
def list_consent_requests(
    status_filter: Optional[str] = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List pending, granted, denied, and revoked consent requests."""
    patient_id = _resolve_patient_id(db, current_user)
    return consent_service.list_requests(db, patient_id, status_filter)


@router.get("/requests/{consent_request_id}", response_model=ConsentRequestItem)
def get_consent_request(
    consent_request_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve detailed information about a single consent request."""
    patient_id = _resolve_patient_id(db, current_user)
    try:
        req = consent_service.get_request(db, patient_id, consent_request_id)
        return ConsentRequestItem(
            id=req.id,
            consent_request_id=req.consent_request_id,
            consent_artefact_id=req.consent_artefact_id,
            requester_type=req.requester_type,
            requester_name=req.requester_name,
            requester_id=req.requester_id,
            facility_name=req.facility_name,
            purpose=req.purpose,
            purpose_text=req.purpose_text,
            categories=req.categories or [],
            status=req.status,
            duration_type=req.duration_type,
            valid_from=req.valid_from,
            valid_to=req.valid_to,
            granted_at=req.granted_at,
            denied_at=req.denied_at,
            revoked_at=req.revoked_at,
            created_at=req.created_at,
        )
    except ABDMException as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)


@router.post("/requests/{consent_request_id}/grant", response_model=ConsentRequestItem)
def grant_consent_request(
    consent_request_id: str,
    payload: ConsentGrantRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Grant patient consent with granular record category selection and duration."""
    patient_id = _resolve_patient_id(db, current_user)
    try:
        return consent_service.grant_consent(
            db,
            patient_id,
            consent_request_id,
            payload.selected_categories,
            payload.duration,
            payload.custom_valid_to,
        )
    except ABDMException as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)


@router.post("/requests/{consent_request_id}/deny", response_model=ConsentRequestItem)
def deny_consent_request(
    consent_request_id: str,
    payload: Optional[ConsentDenyRequest] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Deny consent request."""
    patient_id = _resolve_patient_id(db, current_user)
    try:
        return consent_service.deny_consent(
            db,
            patient_id,
            consent_request_id,
            reason=payload.reason if payload else None,
        )
    except ABDMException as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)


@router.post("/requests/{consent_request_id}/revoke", response_model=ConsentRequestItem)
def revoke_consent_request(
    consent_request_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Revoke previously granted consent."""
    patient_id = _resolve_patient_id(db, current_user)
    try:
        return consent_service.revoke_consent(db, patient_id, consent_request_id)
    except ABDMException as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)
