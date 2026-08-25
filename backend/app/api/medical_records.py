from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.medical_record import (
    MedicalRecordCreate,
    MedicalRecordResponse,
    MedicalRecordUpdate,
)
from app.services.medical_record_service import (
    create_record_for_completed_appointment,
    get_visible_medical_record,
    list_doctor_medical_records,
    list_patient_medical_records,
    list_visible_medical_records,
    update_visible_medical_record,
)

router = APIRouter(
    tags=["Medical Records"],
)


@router.post(
    "/medical-records",
    response_model=MedicalRecordResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a medical record for a completed appointment",
)
def create_medical_record(
    record: MedicalRecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_record_for_completed_appointment(db, current_user, record)


@router.get(
    "/medical-records/me",
    response_model=List[MedicalRecordResponse],
    summary="List medical records visible to the current user",
)
def read_my_medical_records(
    patient_id: Optional[int] = Query(default=None, gt=0),
    doctor_id: Optional[int] = Query(default=None, gt=0),
    diagnosis: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_visible_medical_records(
        db,
        current_user,
        patient_id=patient_id,
        doctor_id=doctor_id,
        diagnosis=diagnosis,
        date_from=date_from,
        date_to=date_to,
    )


@router.get(
    "/medical-records/{record_id}",
    response_model=MedicalRecordResponse,
    summary="Read one medical record",
)
def read_medical_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_visible_medical_record(db, current_user, record_id)


@router.put(
    "/medical-records/{record_id}",
    response_model=MedicalRecordResponse,
    summary="Update a medical record",
)
def update_medical_record(
    record_id: int,
    record_update: MedicalRecordUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_visible_medical_record(db, current_user, record_id, record_update)


@router.get(
    "/patients/{patient_id}/medical-records",
    response_model=List[MedicalRecordResponse],
    summary="List medical records for one patient",
)
def read_patient_medical_records(
    patient_id: int,
    diagnosis: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_patient_medical_records(
        db,
        current_user,
        patient_id=patient_id,
        diagnosis=diagnosis,
        date_from=date_from,
        date_to=date_to,
    )


@router.get(
    "/doctors/{doctor_id}/medical-records",
    response_model=List[MedicalRecordResponse],
    summary="List medical records for one doctor",
)
def read_doctor_medical_records(
    doctor_id: int,
    patient_id: Optional[int] = Query(default=None, gt=0),
    diagnosis: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_doctor_medical_records(
        db,
        current_user,
        doctor_id=doctor_id,
        patient_id=patient_id,
        diagnosis=diagnosis,
        date_from=date_from,
        date_to=date_to,
    )
