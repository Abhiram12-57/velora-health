from datetime import date, datetime
from typing import Any, Dict, Optional

from pydantic import BaseModel, ConfigDict, field_validator


def validate_required_text(value: str, field_name: str) -> str:
    if not value.strip():
        raise ValueError(f"{field_name} is required")
    return value.strip()


def validate_optional_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return value
    normalized = value.strip()
    return normalized or None


class MedicalRecordCreate(BaseModel):
    appointment_id: int
    chief_complaint: str
    symptoms: Optional[str] = None
    diagnosis: str
    treatment_plan: str
    medications: Optional[str] = None
    doctor_notes: Optional[str] = None
    vital_signs: Optional[Dict[str, Any]] = None
    allergies: Optional[str] = None
    follow_up_date: Optional[date] = None
    report_metadata: Optional[Dict[str, Any]] = None
    lab_report_metadata: Optional[Dict[str, Any]] = None
    imaging_metadata: Optional[Dict[str, Any]] = None
    ai_analysis_metadata: Optional[Dict[str, Any]] = None
    prescription_metadata: Optional[Dict[str, Any]] = None

    @field_validator("chief_complaint")
    @classmethod
    def validate_chief_complaint(cls, value: str) -> str:
        return validate_required_text(value, "Chief complaint")

    @field_validator("diagnosis")
    @classmethod
    def validate_diagnosis(cls, value: str) -> str:
        return validate_required_text(value, "Diagnosis")

    @field_validator("treatment_plan")
    @classmethod
    def validate_treatment_plan(cls, value: str) -> str:
        return validate_required_text(value, "Treatment plan")

    @field_validator("symptoms", "medications", "doctor_notes", "allergies")
    @classmethod
    def validate_optional_notes(cls, value: Optional[str]) -> Optional[str]:
        return validate_optional_text(value)


class MedicalRecordUpdate(BaseModel):
    chief_complaint: Optional[str] = None
    symptoms: Optional[str] = None
    diagnosis: Optional[str] = None
    treatment_plan: Optional[str] = None
    medications: Optional[str] = None
    doctor_notes: Optional[str] = None
    vital_signs: Optional[Dict[str, Any]] = None
    allergies: Optional[str] = None
    follow_up_date: Optional[date] = None
    report_metadata: Optional[Dict[str, Any]] = None
    lab_report_metadata: Optional[Dict[str, Any]] = None
    imaging_metadata: Optional[Dict[str, Any]] = None
    ai_analysis_metadata: Optional[Dict[str, Any]] = None
    prescription_metadata: Optional[Dict[str, Any]] = None

    @field_validator("chief_complaint", "diagnosis", "treatment_plan")
    @classmethod
    def validate_required_updates(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        return validate_required_text(value, "Field")

    @field_validator("symptoms", "medications", "doctor_notes", "allergies")
    @classmethod
    def validate_optional_notes(cls, value: Optional[str]) -> Optional[str]:
        return validate_optional_text(value)


class MedicalRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    doctor_id: int
    appointment_id: int
    chief_complaint: str
    symptoms: Optional[str] = None
    diagnosis: str
    treatment_plan: str
    medications: Optional[str] = None
    doctor_notes: Optional[str] = None
    vital_signs: Optional[Dict[str, Any]] = None
    allergies: Optional[str] = None
    follow_up_date: Optional[date] = None
    report_metadata: Optional[Dict[str, Any]] = None
    lab_report_metadata: Optional[Dict[str, Any]] = None
    imaging_metadata: Optional[Dict[str, Any]] = None
    ai_analysis_metadata: Optional[Dict[str, Any]] = None
    prescription_metadata: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime
