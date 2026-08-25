from datetime import date, datetime
import re
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


DOSAGE_PATTERN = re.compile(r"^[A-Za-z0-9./%+\- ]+$")


def normalize_required_text(value: str, field_name: str) -> str:
    normalized = value.strip()
    if not normalized:
        raise ValueError(f"{field_name} is required")
    return normalized


def normalize_optional_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return value
    normalized = value.strip()
    return normalized or None


class PrescriptionItemBase(BaseModel):
    medicine_name: str
    dosage: str
    frequency: str
    duration_days: int = Field(..., gt=0)
    route: Optional[str] = None
    instructions: Optional[str] = None
    quantity: int = Field(..., gt=0)

    @field_validator("medicine_name")
    @classmethod
    def validate_medicine_name(cls, value: str) -> str:
        return normalize_required_text(value, "Medicine name")

    @field_validator("dosage")
    @classmethod
    def validate_dosage(cls, value: str) -> str:
        normalized = normalize_required_text(value, "Dosage")
        if not any(char.isdigit() for char in normalized):
            raise ValueError("Dosage must include an amount")
        if not DOSAGE_PATTERN.fullmatch(normalized):
            raise ValueError("Dosage contains invalid characters")
        return normalized

    @field_validator("frequency")
    @classmethod
    def validate_frequency(cls, value: str) -> str:
        return normalize_required_text(value, "Frequency")

    @field_validator("route", "instructions")
    @classmethod
    def validate_optional_fields(cls, value: Optional[str]) -> Optional[str]:
        return normalize_optional_text(value)


class PrescriptionItemCreate(PrescriptionItemBase):
    pass


class PrescriptionItemUpdate(PrescriptionItemBase):
    pass


class PrescriptionCreate(BaseModel):
    medical_record_id: int
    prescription_date: Optional[date] = None
    notes: Optional[str] = None
    items: List[PrescriptionItemCreate]
    ai_explanation_metadata: Optional[Dict[str, Any]] = None
    reminder_metadata: Optional[Dict[str, Any]] = None
    interaction_check_metadata: Optional[Dict[str, Any]] = None
    pharmacy_metadata: Optional[Dict[str, Any]] = None
    pdf_metadata: Optional[Dict[str, Any]] = None

    @field_validator("items")
    @classmethod
    def validate_items(cls, value: List[PrescriptionItemCreate]):
        if not value:
            raise ValueError("Medicine list cannot be empty")
        return value

    @field_validator("notes")
    @classmethod
    def validate_notes(cls, value: Optional[str]) -> Optional[str]:
        return normalize_optional_text(value)


class PrescriptionUpdate(BaseModel):
    prescription_date: Optional[date] = None
    notes: Optional[str] = None
    items: Optional[List[PrescriptionItemUpdate]] = None
    ai_explanation_metadata: Optional[Dict[str, Any]] = None
    reminder_metadata: Optional[Dict[str, Any]] = None
    interaction_check_metadata: Optional[Dict[str, Any]] = None
    pharmacy_metadata: Optional[Dict[str, Any]] = None
    pdf_metadata: Optional[Dict[str, Any]] = None

    @field_validator("items")
    @classmethod
    def validate_items(cls, value: Optional[List[PrescriptionItemUpdate]]):
        if value is not None and not value:
            raise ValueError("Medicine list cannot be empty")
        return value

    @field_validator("notes")
    @classmethod
    def validate_notes(cls, value: Optional[str]) -> Optional[str]:
        return normalize_optional_text(value)


class PrescriptionItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    prescription_id: int
    medicine_name: str
    dosage: str
    frequency: str
    duration_days: int
    route: Optional[str] = None
    instructions: Optional[str] = None
    quantity: int


class PrescriptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    medical_record_id: int
    patient_id: int
    doctor_id: int
    prescription_date: date
    notes: Optional[str] = None
    ai_explanation_metadata: Optional[Dict[str, Any]] = None
    reminder_metadata: Optional[Dict[str, Any]] = None
    interaction_check_metadata: Optional[Dict[str, Any]] = None
    pharmacy_metadata: Optional[Dict[str, Any]] = None
    pdf_metadata: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime
    items: List[PrescriptionItemResponse]
