from datetime import datetime, time
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, field_validator

VALID_WEEKDAYS = {
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
}


def validate_phone_number(value: Optional[str]) -> Optional[str]:
    if value is None:
        return value

    normalized = value.strip()
    digits = [char for char in normalized if char.isdigit()]

    if len(digits) < 10 or len(digits) > 15:
        raise ValueError("Phone number must contain 10 to 15 digits")

    allowed_chars = set("0123456789+ -()")
    if any(char not in allowed_chars for char in normalized):
        raise ValueError("Phone number contains invalid characters")

    return normalized


class WeeklyScheduleItem(BaseModel):
    day: str
    start: str
    end: str

    @field_validator("day")
    @classmethod
    def validate_day(cls, value: str) -> str:
        normalized = value.strip().upper()
        if normalized not in VALID_WEEKDAYS:
            raise ValueError("Day must be a valid weekday")
        return normalized

    @field_validator("start", "end")
    @classmethod
    def validate_time_format(cls, value: str) -> str:
        try:
            time.fromisoformat(value)
        except ValueError as exc:
            raise ValueError("Time must use HH:MM 24-hour format") from exc

        if len(value) != 5:
            raise ValueError("Time must use HH:MM 24-hour format")

        return value


class DoctorBase(BaseModel):
    specialization: Optional[str] = None
    qualification: Optional[str] = None
    years_of_experience: Optional[int] = None
    medical_license_number: Optional[str] = None
    hospital_name: Optional[str] = None
    consultation_fee: Optional[float] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    consultation_duration_minutes: Optional[int] = None
    weekly_schedule: Optional[List[WeeklyScheduleItem]] = None

    @field_validator("specialization", "qualification", "medical_license_number")
    @classmethod
    def validate_required_text(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and not value.strip():
            raise ValueError("Field cannot be empty")
        return value.strip() if value is not None else value

    @field_validator("years_of_experience")
    @classmethod
    def validate_experience(cls, value: Optional[int]) -> Optional[int]:
        if value is not None and (value < 0 or value > 80):
            raise ValueError("Years of experience must be between 0 and 80")
        return value

    @field_validator("medical_license_number")
    @classmethod
    def validate_license_number(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value

        allowed_chars = set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-/")
        if len(value) < 4 or len(value) > 100:
            raise ValueError("Medical license number must be 4 to 100 characters")
        if any(char not in allowed_chars for char in value):
            raise ValueError("Medical license number contains invalid characters")
        return value

    @field_validator("consultation_fee")
    @classmethod
    def validate_consultation_fee(cls, value: Optional[float]) -> Optional[float]:
        if value is not None and value < 0:
            raise ValueError("Consultation fee cannot be negative")
        return value

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: Optional[str]) -> Optional[str]:
        return validate_phone_number(value)

    @field_validator("consultation_duration_minutes")
    @classmethod
    def validate_consultation_duration(cls, value: Optional[int]) -> Optional[int]:
        if value is not None and (value < 5 or value > 240):
            raise ValueError("Consultation duration must be between 5 and 240 minutes")
        return value

    @field_validator("weekly_schedule")
    @classmethod
    def validate_weekly_schedule(
        cls,
        value: Optional[List[WeeklyScheduleItem]],
    ) -> Optional[List[WeeklyScheduleItem]]:
        if value is None:
            return value

        seen_days = set()

        for item in value:
            if item.day in seen_days:
                raise ValueError("Weekly schedule cannot contain duplicate days")
            seen_days.add(item.day)

            start_time = time.fromisoformat(item.start)
            end_time = time.fromisoformat(item.end)

            if start_time >= end_time:
                raise ValueError("Schedule start time must be before end time")

        return value


class DoctorCreate(DoctorBase):
    specialization: str
    qualification: str
    years_of_experience: int
    medical_license_number: str
    consultation_fee: float
    phone: str
    consultation_duration_minutes: int = 30
    weekly_schedule: List[WeeklyScheduleItem]


class DoctorUpdate(DoctorBase):
    pass


class DoctorResponse(DoctorBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    display_name: str
    specialization: str
    qualification: str
    years_of_experience: int
    medical_license_number: str
    consultation_fee: float
    phone: str
    consultation_duration_minutes: int
    weekly_schedule: List[WeeklyScheduleItem]
    created_at: datetime
    updated_at: datetime
