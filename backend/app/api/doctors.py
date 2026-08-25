from typing import List

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user, require_doctor_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.doctor import DoctorCreate, DoctorResponse, DoctorUpdate
from app.services.doctor_service import (
    create_current_doctor_profile,
    delete_current_doctor_profile,
    get_current_doctor_profile,
    get_doctor_profile,
    list_doctor_profiles,
    search_doctor_profiles,
    update_current_doctor_profile,
)

router = APIRouter(
    prefix="/doctors",
    tags=["Doctors"],
)


@router.post(
    "",
    response_model=DoctorResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_doctor_profile(
    doctor: DoctorCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_doctor_user),
):
    return create_current_doctor_profile(db, current_user, doctor)


@router.get(
    "/me",
    response_model=DoctorResponse,
)
def read_doctor_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_doctor_user),
):
    return get_current_doctor_profile(db, current_user)


@router.put(
    "/me",
    response_model=DoctorResponse,
)
def update_doctor_profile(
    doctor_update: DoctorUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_doctor_user),
):
    return update_current_doctor_profile(db, current_user, doctor_update)


@router.delete(
    "/me",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_doctor_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_doctor_user),
):
    delete_current_doctor_profile(db, current_user)
    return None


@router.get(
    "",
    response_model=List[DoctorResponse],
)
def list_doctors(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_doctor_profiles(db, skip=skip, limit=limit)


@router.get(
    "/search",
    response_model=List[DoctorResponse],
)
def search_doctors(
    specialization: str = Query(..., min_length=1),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return search_doctor_profiles(
        db,
        specialization=specialization,
        skip=skip,
        limit=limit,
    )


@router.get(
    "/{doctor_id}",
    response_model=DoctorResponse,
)
def read_doctor(
    doctor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_doctor_profile(db, doctor_id)
