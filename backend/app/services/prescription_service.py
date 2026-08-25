from datetime import date
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.crud.doctor import get_doctor, get_doctor_by_user
from app.crud.medical_record import get_medical_record
from app.crud.patient import get_patient, get_patient_by_user
from app.crud.prescription import (
    apply_prescription_filters,
    create_prescription,
    delete_prescription,
    get_prescription,
    get_prescription_by_medical_record,
    list_prescriptions,
    prescription_query,
    update_prescription,
)
from app.models.appointment import AppointmentStatus
from app.models.prescription import Prescription
from app.models.user import User, UserRole
from app.schemas.prescription import PrescriptionCreate, PrescriptionUpdate


def _ensure_valid_date_range(
    date_from: Optional[date],
    date_to: Optional[date],
) -> None:
    if date_from and date_to and date_from > date_to:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="date_from cannot be after date_to",
        )


def _ensure_doctor_can_write(current_user: User, doctor_id: int) -> None:
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors can create prescriptions",
        )

    if (
        current_user.doctor_profile is None
        or current_user.doctor_profile.id != doctor_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doctors can manage prescriptions only for their own patients",
        )


def _ensure_can_view_prescription(
    db: Session,
    current_user: User,
    prescription: Prescription,
) -> None:
    if current_user.role == UserRole.ADMIN:
        return

    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if patient and patient.id == prescription.patient_id:
            return

    if current_user.role == UserRole.DOCTOR and current_user.doctor_profile:
        if current_user.doctor_profile.id == prescription.doctor_id:
            return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Not authorized to access this prescription",
    )


def _ensure_can_modify_prescription(
    current_user: User,
    prescription: Prescription,
) -> None:
    if current_user.role == UserRole.ADMIN:
        return

    if current_user.role == UserRole.DOCTOR and current_user.doctor_profile:
        if current_user.doctor_profile.id == prescription.doctor_id:
            return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Only assigned doctors or admins can modify prescriptions",
    )


def create_prescription_for_medical_record(
    db: Session,
    current_user: User,
    prescription: PrescriptionCreate,
) -> Prescription:
    medical_record = get_medical_record(db, prescription.medical_record_id)

    if medical_record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Medical record not found",
        )

    appointment = medical_record.appointment

    if appointment is None or appointment.status != AppointmentStatus.COMPLETED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Prescription can only be created for completed appointments",
        )

    _ensure_doctor_can_write(current_user, medical_record.doctor_id)

    existing_prescription = get_prescription_by_medical_record(
        db,
        prescription.medical_record_id,
    )

    if existing_prescription:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Prescription already exists for this medical record",
        )

    return create_prescription(
        db,
        patient_id=medical_record.patient_id,
        doctor_id=medical_record.doctor_id,
        prescription=prescription,
    )


def get_visible_prescription(
    db: Session,
    current_user: User,
    prescription_id: int,
) -> Prescription:
    prescription = get_prescription(db, prescription_id)

    if prescription is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Prescription not found",
        )

    _ensure_can_view_prescription(db, current_user, prescription)
    return prescription


def update_visible_prescription(
    db: Session,
    current_user: User,
    prescription_id: int,
    prescription_update: PrescriptionUpdate,
) -> Prescription:
    prescription = get_visible_prescription(db, current_user, prescription_id)
    _ensure_can_modify_prescription(current_user, prescription)

    return update_prescription(db, prescription, prescription_update)


def delete_visible_prescription(
    db: Session,
    current_user: User,
    prescription_id: int,
) -> None:
    prescription = get_visible_prescription(db, current_user, prescription_id)
    _ensure_can_modify_prescription(current_user, prescription)
    delete_prescription(db, prescription)


def list_visible_prescriptions(
    db: Session,
    current_user: User,
    patient_id: Optional[int] = None,
    doctor_id: Optional[int] = None,
    medicine: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    _ensure_valid_date_range(date_from, date_to)

    if current_user.role == UserRole.ADMIN:
        return list_prescriptions(
            db,
            patient_id=patient_id,
            doctor_id=doctor_id,
            medicine=medicine,
            date_from=date_from,
            date_to=date_to,
        )

    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if patient is None:
            return []
        patient_id = patient.id

    elif current_user.role == UserRole.DOCTOR:
        doctor = get_doctor_by_user(db, current_user.id)
        if doctor is None:
            return []
        doctor_id = doctor.id

    query = apply_prescription_filters(
        prescription_query(db),
        patient_id=patient_id,
        doctor_id=doctor_id,
        medicine=medicine,
        date_from=date_from,
        date_to=date_to,
    )

    return query.order_by(Prescription.prescription_date.desc()).all()


def list_patient_prescriptions(
    db: Session,
    current_user: User,
    patient_id: int,
    doctor_id: Optional[int] = None,
    medicine: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    patient = get_patient(db, patient_id)

    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found",
        )

    if current_user.role == UserRole.PATIENT:
        current_patient = get_patient_by_user(db, current_user.id)
        if current_patient is None or current_patient.id != patient_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients can view only their own prescriptions",
            )

    return list_visible_prescriptions(
        db,
        current_user,
        patient_id=patient_id,
        doctor_id=doctor_id,
        medicine=medicine,
        date_from=date_from,
        date_to=date_to,
    )


def list_doctor_prescriptions(
    db: Session,
    current_user: User,
    doctor_id: int,
    patient_id: Optional[int] = None,
    medicine: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    doctor = get_doctor(db, doctor_id)

    if doctor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor profile not found",
        )

    if current_user.role == UserRole.DOCTOR:
        current_doctor = get_doctor_by_user(db, current_user.id)
        if current_doctor is None or current_doctor.id != doctor_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Doctors can view only their own prescriptions",
            )

    return list_visible_prescriptions(
        db,
        current_user,
        patient_id=patient_id,
        doctor_id=doctor_id,
        medicine=medicine,
        date_from=date_from,
        date_to=date_to,
    )
