from datetime import date
import logging
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.auth.dependencies import require_admin_user
from app.db.database import get_db
from app.models.appointment import Appointment, AppointmentStatus
from app.models.doctor import Doctor
from app.models.patient import Patient
from app.models.user import User
from app.schemas.admin import (
    AdminAppointmentResponse,
    AdminDashboardResponse,
    AdminDoctorResponse,
    AdminPatientResponse,
    AdminUserResponse,
    DoctorVerificationUpdate,
    UserStatusUpdate,
)

router = APIRouter(prefix="/admin", tags=["Admin"])
logger = logging.getLogger(__name__)


def user_response(user: User) -> AdminUserResponse:
    return AdminUserResponse(
        id=user.id, full_name=user.full_name, email=user.email, role=user.role,
        is_active=user.is_active, is_verified=user.is_verified, created_at=user.created_at,
    )


def appointment_response(appointment: Appointment) -> AdminAppointmentResponse:
    return AdminAppointmentResponse(
        id=appointment.id, patient_id=appointment.patient_id,
        patient_name=f"{appointment.patient.first_name} {appointment.patient.last_name}",
        doctor_id=appointment.doctor_id, doctor_name=appointment.doctor.user.full_name,
        appointment_date=appointment.appointment_date, appointment_start=appointment.appointment_start,
        appointment_end=appointment.appointment_end, status=appointment.status,
        meeting_type=appointment.meeting_type.value, reason=appointment.reason,
    )


@router.get("/dashboard", response_model=AdminDashboardResponse)
def read_dashboard(db: Session = Depends(get_db), _: User = Depends(require_admin_user)):
    counts = dict(db.query(Appointment.status, func.count(Appointment.id)).group_by(Appointment.status).all())
    return AdminDashboardResponse(
        total_users=db.query(User).count(), total_patients=db.query(Patient).count(),
        total_doctors=db.query(Doctor).count(), total_appointments=db.query(Appointment).count(),
        appointment_status_counts={item.value: count for item, count in counts.items()},
    )


@router.get("/users", response_model=List[AdminUserResponse])
def list_users(db: Session = Depends(get_db), _: User = Depends(require_admin_user)):
    return [user_response(user) for user in db.query(User).order_by(User.created_at.desc()).all()]


@router.patch("/users/{user_id}/status", response_model=AdminUserResponse)
def update_user_status(
    user_id: int, update: UserStatusUpdate, db: Session = Depends(get_db), admin: User = Depends(require_admin_user)
):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.id == admin.id and not update.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Admins cannot deactivate their own account")
    user.is_active = update.is_active
    db.commit()
    db.refresh(user)
    return user_response(user)


@router.get("/doctors", response_model=List[AdminDoctorResponse])
def list_admin_doctors(db: Session = Depends(get_db), _: User = Depends(require_admin_user)):
    return [
        AdminDoctorResponse(**user_response(doctor.user).model_dump(), doctor_id=doctor.id,
            specialization=doctor.specialization, qualification=doctor.qualification,
            medical_license_number=doctor.medical_license_number, hospital_name=doctor.hospital_name,
            weekly_schedule=doctor.weekly_schedule)
        for doctor in db.query(Doctor).order_by(Doctor.created_at.desc()).all()
    ]


@router.patch("/doctors/{doctor_id}/verification", response_model=AdminDoctorResponse)
def update_doctor_verification(
    doctor_id: int,
    update: DoctorVerificationUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin_user),
):
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if doctor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor profile not found")

    doctor.user.is_verified = update.is_verified
    db.commit()
    db.refresh(doctor.user)
    logger.info(
        "admin_doctor_credential_review_updated",
        extra={"admin_user_id": admin.id, "doctor_user_id": doctor.user_id, "doctor_profile_id": doctor.id, "is_verified": update.is_verified},
    )
    return AdminDoctorResponse(
        **user_response(doctor.user).model_dump(),
        doctor_id=doctor.id,
        specialization=doctor.specialization,
        qualification=doctor.qualification,
        medical_license_number=doctor.medical_license_number,
        hospital_name=doctor.hospital_name,
        weekly_schedule=doctor.weekly_schedule,
    )


@router.get("/patients", response_model=List[AdminPatientResponse])
def list_admin_patients(db: Session = Depends(get_db), _: User = Depends(require_admin_user)):
    return [
        AdminPatientResponse(**user_response(patient.user).model_dump(), patient_id=patient.id,
            first_name=patient.first_name, last_name=patient.last_name)
        for patient in db.query(Patient).order_by(Patient.created_at.desc()).all()
    ]


@router.get("/appointments", response_model=List[AdminAppointmentResponse])
def list_admin_appointments(
    appointment_status: Optional[AppointmentStatus] = Query(default=None, alias="status"),
    appointment_date: Optional[date] = None,
    doctor_id: Optional[int] = Query(default=None, gt=0),
    patient_id: Optional[int] = Query(default=None, gt=0),
    db: Session = Depends(get_db), _: User = Depends(require_admin_user),
):
    query = db.query(Appointment)
    if appointment_status is not None:
        query = query.filter(Appointment.status == appointment_status)
    if appointment_date is not None:
        query = query.filter(Appointment.appointment_date == appointment_date)
    if doctor_id is not None:
        query = query.filter(Appointment.doctor_id == doctor_id)
    if patient_id is not None:
        query = query.filter(Appointment.patient_id == patient_id)
    return [appointment_response(item) for item in query.order_by(Appointment.appointment_date.desc(), Appointment.appointment_start.desc()).all()]


@router.get("/appointments/{appointment_id}", response_model=AdminAppointmentResponse)
def read_admin_appointment(appointment_id: int, db: Session = Depends(get_db), _: User = Depends(require_admin_user)):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if appointment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")
    return appointment_response(appointment)
