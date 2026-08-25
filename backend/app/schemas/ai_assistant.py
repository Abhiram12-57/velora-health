from datetime import datetime
from typing import Any, Dict, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


DISCLAIMER = (
    "This information is educational and not a medical diagnosis. "
    "Please consult a qualified healthcare professional for medical advice."
)


def normalize_text(value: str, field_name: str) -> str:
    normalized = value.strip()
    if not normalized:
        raise ValueError(f"{field_name} is required")
    return normalized


class AIChatRequest(BaseModel):
    message: str
    patient_id: Optional[int] = None

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        return normalize_text(value, "Message")


class PrescriptionSummaryRequest(BaseModel):
    prescription_id: int = Field(..., gt=0)


class MedicalRecordSummaryRequest(BaseModel):
    medical_record_id: int = Field(..., gt=0)


class DocumentSummaryRequest(BaseModel):
    document_id: int = Field(..., gt=0)


class AISummaryResponse(BaseModel):
    summary: str
    disclaimer: str = DISCLAIMER
    provider: str
    model: str
    context: Dict[str, Any] = {}


class AIChatResponse(BaseModel):
    message: str
    disclaimer: str = DISCLAIMER
    provider: str
    model: str
    context: Dict[str, Any] = {}


class AIInteractionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    patient_id: Optional[int] = None
    feature: str
    provider: str
    model: str
    response: str
    context_metadata: Optional[Dict[str, Any]] = None
    created_at: datetime
