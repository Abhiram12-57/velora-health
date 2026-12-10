from datetime import date, datetime, time
from typing import Dict, List, Optional

from pydantic import BaseModel, EmailStr

from app.models.appointment import AppointmentStatus
from app.models.user import UserRole


class AdminUserResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: UserRole
    is_active: bool
    is_verified: bool
    created_at: datetime


class AdminDoctorResponse(AdminUserResponse):
    doctor_id: int
    specialization: str
    qualification: str
    medical_license_number: str
    hospital_name: Optional[str] = None
    weekly_schedule: List[Dict[str, str]]


class DoctorVerificationUpdate(BaseModel):
    is_verified: bool


class AdminPatientResponse(AdminUserResponse):
    patient_id: int
    first_name: str
    last_name: str


class AdminAppointmentResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: str
    doctor_id: int
    doctor_name: str
    appointment_date: date
    appointment_start: time
    appointment_end: time
    status: AppointmentStatus
    meeting_type: str
    reason: str


class AdminDashboardResponse(BaseModel):
    total_users: int
    total_patients: int
    total_doctors: int
    total_appointments: int
    appointment_status_counts: Dict[str, int]


class UserStatusUpdate(BaseModel):
    is_active: bool
