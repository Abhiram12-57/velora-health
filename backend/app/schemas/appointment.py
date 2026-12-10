from datetime import date, datetime, time
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, field_validator

from app.models.appointment import AppointmentStatus, CancellationActor, MeetingType


def validate_hh_mm(value: time) -> time:
    if value.second != 0 or value.microsecond != 0:
        raise ValueError("Time must use HH:MM format")
    return value


class AppointmentCreate(BaseModel):
    doctor_id: int
    appointment_date: date
    appointment_start: time
    meeting_type: MeetingType
    reason: str
    symptoms: Optional[str] = None

    @field_validator("appointment_start")
    @classmethod
    def validate_start_time(cls, value: time) -> time:
        return validate_hh_mm(value)

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Reason is required")
        return value.strip()


class AppointmentUpdate(BaseModel):
    appointment_date: Optional[date] = None
    appointment_start: Optional[time] = None
    meeting_type: Optional[MeetingType] = None
    reason: Optional[str] = None
    symptoms: Optional[str] = None

    @field_validator("appointment_start")
    @classmethod
    def validate_start_time(cls, value: Optional[time]) -> Optional[time]:
        return validate_hh_mm(value) if value is not None else value

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and not value.strip():
            raise ValueError("Reason cannot be empty")
        return value.strip() if value is not None else value


class AppointmentCancel(BaseModel):
    cancellation_reason: str = "Cancelled by user"

    @field_validator("cancellation_reason")
    @classmethod
    def validate_cancellation_reason(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Cancellation reason is required")
        return value.strip()


class AppointmentNotes(BaseModel):
    doctor_notes: str

    @field_validator("doctor_notes")
    @classmethod
    def validate_doctor_notes(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Doctor notes are required")
        return value.strip()


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    appointment_number: UUID
    patient_id: int
    doctor_id: int
    appointment_date: date
    appointment_start: time
    appointment_end: time
    status: AppointmentStatus
    meeting_type: MeetingType
    reason: str
    symptoms: Optional[str] = None
    doctor_notes: Optional[str] = None
    cancellation_reason: Optional[str] = None
    cancelled_at: Optional[datetime] = None
    cancelled_by: Optional[CancellationActor] = None
    created_at: datetime
    updated_at: datetime


class AvailableSlot(BaseModel):
    doctor_id: int
    appointment_date: date
    start: time
    end: time


class AvailableSlotsResponse(BaseModel):
    doctor_id: int
    appointment_date: date
    slots: List[AvailableSlot]


class AppointmentPreparationResponse(BaseModel):
    appointment_id: int
    doctor_name: str
    specialty: str
    reason_for_visit: str
    date: str
    time: str
    questions_to_ask: List[str]
    documents_to_bring: List[str]
    topics_to_discuss: List[str]
    disclaimer: str

