from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.crud.doctor import (
    create_doctor,
    delete_doctor,
    get_doctor,
    get_doctor_by_license_number,
    get_doctor_by_user,
    list_doctors,
    search_doctors_by_specialization,
    update_doctor,
)
from app.models.doctor import Doctor
from app.models.user import User
from app.schemas.doctor import DoctorCreate, DoctorUpdate


def create_current_doctor_profile(
    db: Session,
    current_user: User,
    doctor: DoctorCreate,
) -> Doctor:
    existing_doctor = get_doctor_by_user(db, current_user.id)

    if existing_doctor:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Doctor profile already exists",
        )

    existing_license = get_doctor_by_license_number(
        db,
        doctor.medical_license_number,
    )

    if existing_license:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Medical license number already exists",
        )

    return create_doctor(db, current_user.id, doctor)


def get_current_doctor_profile(db: Session, current_user: User) -> Doctor:
    doctor = get_doctor_by_user(db, current_user.id)

    if doctor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor profile not found",
        )

    return doctor


def update_current_doctor_profile(
    db: Session,
    current_user: User,
    doctor_update: DoctorUpdate,
) -> Doctor:
    doctor = get_current_doctor_profile(db, current_user)

    if (
        doctor_update.medical_license_number
        and doctor_update.medical_license_number != doctor.medical_license_number
    ):
        existing_license = get_doctor_by_license_number(
            db,
            doctor_update.medical_license_number,
        )

        if existing_license:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Medical license number already exists",
            )

    return update_doctor(db, doctor, doctor_update)


def delete_current_doctor_profile(db: Session, current_user: User) -> None:
    doctor = get_current_doctor_profile(db, current_user)
    delete_doctor(db, doctor)


def get_doctor_profile(db: Session, doctor_id: int) -> Doctor:
    doctor = get_doctor(db, doctor_id)

    if doctor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor profile not found",
        )

    return doctor


def list_doctor_profiles(db: Session, skip: int = 0, limit: int = 100):
    return list_doctors(db, skip=skip, limit=limit)


def search_doctor_profiles(
    db: Session,
    specialization: str,
    skip: int = 0,
    limit: int = 100,
):
    if not specialization.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Specialization search term is required",
        )

    return search_doctors_by_specialization(
        db,
        specialization=specialization.strip(),
        skip=skip,
        limit=limit,
    )
