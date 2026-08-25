from datetime import date
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.crud.appointment import get_appointment
from app.crud.doctor import get_doctor, get_doctor_by_user
from app.crud.medical_record import (
    apply_medical_record_filters,
    create_medical_record,
    get_medical_record,
    get_medical_record_by_appointment,
    list_medical_records,
    medical_record_query,
    update_medical_record,
)
from app.crud.patient import get_patient, get_patient_by_user
from app.models.appointment import Appointment, AppointmentStatus
from app.models.medical_record import MedicalRecord
from app.models.user import User, UserRole
from app.schemas.medical_record import MedicalRecordCreate, MedicalRecordUpdate


def _get_completed_appointment(db: Session, appointment_id: int) -> Appointment:
    appointment = get_appointment(db, appointment_id)

    if appointment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found",
        )

    if appointment.status != AppointmentStatus.COMPLETED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Medical records can only be created for completed appointments",
        )

    return appointment


def _ensure_can_create_for_appointment(
    current_user: User,
    appointment: Appointment,
) -> None:
    if current_user.role == UserRole.ADMIN:
        return

    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors or admins can create medical records",
        )

    if (
        current_user.doctor_profile is None
        or current_user.doctor_profile.id != appointment.doctor_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doctors can create records only for their own appointments",
        )


def _ensure_can_edit_record(current_user: User, record: MedicalRecord) -> None:
    if current_user.role == UserRole.ADMIN:
        return

    if current_user.role == UserRole.DOCTOR and current_user.doctor_profile:
        if current_user.doctor_profile.id == record.doctor_id:
            return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Only assigned doctors or admins can edit medical records",
    )


def create_record_for_completed_appointment(
    db: Session,
    current_user: User,
    record: MedicalRecordCreate,
) -> MedicalRecord:
    appointment = _get_completed_appointment(db, record.appointment_id)
    _ensure_can_create_for_appointment(current_user, appointment)

    existing_record = get_medical_record_by_appointment(db, record.appointment_id)

    if existing_record:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Medical record already exists for this appointment",
        )

    return create_medical_record(
        db,
        patient_id=appointment.patient_id,
        doctor_id=appointment.doctor_id,
        record=record,
    )


def get_visible_medical_record(
    db: Session,
    current_user: User,
    record_id: int,
) -> MedicalRecord:
    record = get_medical_record(db, record_id)

    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Medical record not found",
        )

    if current_user.role == UserRole.ADMIN:
        return record

    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if patient and patient.id == record.patient_id:
            return record

    if current_user.role == UserRole.DOCTOR and current_user.doctor_profile:
        if current_user.doctor_profile.id == record.doctor_id:
            return record

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Not authorized to access this medical record",
    )


def update_visible_medical_record(
    db: Session,
    current_user: User,
    record_id: int,
    record_update: MedicalRecordUpdate,
) -> MedicalRecord:
    record = get_visible_medical_record(db, current_user, record_id)
    _ensure_can_edit_record(current_user, record)

    return update_medical_record(db, record, record_update)


def list_visible_medical_records(
    db: Session,
    current_user: User,
    patient_id: Optional[int] = None,
    doctor_id: Optional[int] = None,
    diagnosis: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    if date_from and date_to and date_from > date_to:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="date_from cannot be after date_to",
        )

    if current_user.role == UserRole.ADMIN:
        return list_medical_records(
            db,
            patient_id=patient_id,
            doctor_id=doctor_id,
            diagnosis=diagnosis,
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

    query = apply_medical_record_filters(
        medical_record_query(db),
        patient_id=patient_id,
        doctor_id=doctor_id,
        diagnosis=diagnosis,
        date_from=date_from,
        date_to=date_to,
    )

    return query.order_by(MedicalRecord.created_at.desc()).all()


def list_patient_medical_records(
    db: Session,
    current_user: User,
    patient_id: int,
    diagnosis: Optional[str] = None,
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
                detail="Patients can view only their own medical records",
            )

    return list_visible_medical_records(
        db,
        current_user,
        patient_id=patient_id,
        diagnosis=diagnosis,
        date_from=date_from,
        date_to=date_to,
    )


def list_doctor_medical_records(
    db: Session,
    current_user: User,
    doctor_id: int,
    patient_id: Optional[int] = None,
    diagnosis: Optional[str] = None,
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
                detail="Doctors can view only their own medical records",
            )

    return list_visible_medical_records(
        db,
        current_user,
        patient_id=patient_id,
        doctor_id=doctor_id,
        diagnosis=diagnosis,
        date_from=date_from,
        date_to=date_to,
    )
