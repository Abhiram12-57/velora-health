from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


SAFETY_NOTICE = (
    "This information is for educational purposes only and does not constitute a clinical diagnosis, "
    "prescription, or medical advice. Please consult a qualified healthcare professional for medical decisions."
)
DISCLAIMER = SAFETY_NOTICE


def normalize_text(value: str, field_name: str) -> str:
    normalized = value.strip()
    if not normalized:
        raise ValueError(f"{field_name} is required")
    return normalized


class AIChatRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = None
    patient_id: Optional[int] = None
    include_health_context: bool = False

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


class DocumentQuestionRequest(BaseModel):
    document_id: int = Field(..., gt=0)
    question: str

    @field_validator("question")
    @classmethod
    def validate_question(cls, value: str) -> str:
        return normalize_text(value, "Question")


class AIChatResponse(BaseModel):
    """Canonical AI response structure consumed across Velora."""
    message: str
    provider: str
    source: str
    conversation_id: str
    safety_notice: str = SAFETY_NOTICE
    created_at: str

    # Compatibility attributes
    reply: Optional[str] = None
    answer: Optional[str] = None
    disclaimer: str = DISCLAIMER
    model: Optional[str] = None
    context: Dict[str, Any] = {}

    def model_post_init(self, __context: Any) -> None:
        if not self.reply:
            self.reply = self.message
        if not self.answer:
            self.answer = self.message
        if not self.model:
            self.model = self.provider


class AISummaryResponse(BaseModel):
    summary: str
    answer: Optional[str] = None
    message: Optional[str] = None
    disclaimer: str = DISCLAIMER
    safety_notice: str = SAFETY_NOTICE
    provider: str
    model: str
    source: str = "velora_doc_service"
    context: Dict[str, Any] = {}
    created_at: Optional[str] = None

    def model_post_init(self, __context: Any) -> None:
        if not self.answer:
            self.answer = self.summary
        if not self.message:
            self.message = self.summary
        if not self.created_at:
            self.created_at = datetime.utcnow().isoformat()


class AIConversationCreate(BaseModel):
    title: Optional[str] = "New Conversation"


class AIConversationUpdate(BaseModel):
    title: str

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        return normalize_text(value, "Title")


class AIConversationMessageItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    conversation_id: str
    role: str
    content: str
    provider: Optional[str] = None
    model: Optional[str] = None
    source: Optional[str] = None
    safety_notice: Optional[str] = None
    created_at: datetime


class AIConversationListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    created_at: datetime
    updated_at: datetime
    message_count: Optional[int] = 0
    last_message_preview: Optional[str] = None


class AIConversationDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    created_at: datetime
    updated_at: datetime
    messages: List[AIConversationMessageItem] = []


class DrugInteractionCheckRequest(BaseModel):
    medications: List[str]
    allergies: Optional[List[str]] = None
    patient_id: Optional[int] = None


class DrugInteractionCheckResponse(BaseModel):
    overall_safety: str
    medications_analyzed: List[str]
    allergies_screened: List[str]
    interactions_count: int
    allergy_warnings_count: int
    interactions: List[Dict[str, Any]]
    allergy_warnings: List[Dict[str, Any]]
    clinical_disclaimer: str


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
