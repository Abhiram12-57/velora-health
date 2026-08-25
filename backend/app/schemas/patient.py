from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator


VALID_BLOOD_GROUPS = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}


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


class PatientBase(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    phone: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    postal_code: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None

    @field_validator("first_name", "last_name")
    @classmethod
    def validate_required_names(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and not value.strip():
            raise ValueError("Name fields cannot be empty")
        return value.strip() if value is not None else value

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, value: Optional[date]) -> Optional[date]:
        if value is None:
            return value
        if value >= date.today():
            raise ValueError("Date of birth must be in the past")
        return value

    @field_validator("blood_group")
    @classmethod
    def validate_blood_group(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        normalized = value.strip().upper()
        if normalized not in VALID_BLOOD_GROUPS:
            raise ValueError("Blood group must be one of A+, A-, B+, B-, AB+, AB-, O+, O-")
        return normalized

    @field_validator("phone", "emergency_contact_phone")
    @classmethod
    def validate_phone(cls, value: Optional[str]) -> Optional[str]:
        return validate_phone_number(value)

    @field_validator("height_cm")
    @classmethod
    def validate_height(cls, value: Optional[float]) -> Optional[float]:
        if value is not None and (value < 30 or value > 300):
            raise ValueError("Height must be between 30 and 300 cm")
        return value

    @field_validator("weight_kg")
    @classmethod
    def validate_weight(cls, value: Optional[float]) -> Optional[float]:
        if value is not None and (value < 1 or value > 500):
            raise ValueError("Weight must be between 1 and 500 kg")
        return value


class PatientCreate(PatientBase):
    first_name: str
    last_name: str
    date_of_birth: date
    gender: str
    blood_group: str
    phone: str


class PatientUpdate(PatientBase):
    pass


class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    first_name: str
    last_name: str
    date_of_birth: date
    gender: str
    blood_group: str
    phone: str
    created_at: datetime
    updated_at: datetime
