from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import require_patient_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.patient import PatientCreate, PatientResponse, PatientUpdate
from app.services.patient_service import (
    create_current_patient_profile,
    delete_current_patient_profile,
    get_current_patient_profile,
    update_current_patient_profile,
)

router = APIRouter(
    prefix="/patients",
    tags=["Patients"],
)


@router.post(
    "",
    response_model=PatientResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_patient_profile(
    patient: PatientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return create_current_patient_profile(db, current_user, patient)


@router.get(
    "/me",
    response_model=PatientResponse,
)
def read_patient_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return get_current_patient_profile(db, current_user)


@router.put(
    "/me",
    response_model=PatientResponse,
)
def update_patient_profile(
    patient_update: PatientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return update_current_patient_profile(db, current_user, patient_update)


@router.delete(
    "/me",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_patient_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    delete_current_patient_profile(db, current_user)
    return None
