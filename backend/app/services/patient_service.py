from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.crud.patient import (
    create_patient,
    delete_patient,
    get_patient_by_user,
    update_patient,
)
from app.models.patient import Patient
from app.models.user import User
from app.schemas.patient import PatientCreate, PatientUpdate


def create_current_patient_profile(
    db: Session,
    current_user: User,
    patient: PatientCreate,
) -> Patient:
    existing_patient = get_patient_by_user(db, current_user.id)

    if existing_patient:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Patient profile already exists",
        )

    return create_patient(db, current_user.id, patient)


def get_current_patient_profile(db: Session, current_user: User) -> Patient:
    patient = get_patient_by_user(db, current_user.id)

    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found",
        )

    return patient


def update_current_patient_profile(
    db: Session,
    current_user: User,
    patient_update: PatientUpdate,
) -> Patient:
    patient = get_current_patient_profile(db, current_user)
    return update_patient(db, patient, patient_update)


def delete_current_patient_profile(db: Session, current_user: User) -> None:
    patient = get_current_patient_profile(db, current_user)
    delete_patient(db, patient)
