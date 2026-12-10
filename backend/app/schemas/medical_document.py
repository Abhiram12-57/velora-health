from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator

from app.models.medical_document import DocumentCategory


class MedicalDocumentUpload(BaseModel):
    patient_id: int
    doctor_id: Optional[int] = None
    medical_record_id: Optional[int] = None
    document_category: DocumentCategory
    description: Optional[str] = None

class MedicalDocumentUpdate(BaseModel):
    document_category: Optional[DocumentCategory] = None
    description: Optional[str] = None

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        normalized = value.strip()
        return normalized or None



class MedicalDocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    doctor_id: Optional[int] = None
    medical_record_id: Optional[int] = None
    filename: str
    original_filename: str
    file_type: str
    mime_type: str
    file_size: int
    storage_path: str
    document_category: DocumentCategory
    uploaded_by: int
    upload_date: datetime
    description: Optional[str] = None
    is_ai_processed: bool
    ai_summary: Optional[str] = None
    created_at: datetime
