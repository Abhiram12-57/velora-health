from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.ai_assistant import (
    AIChatRequest,
    AIChatResponse,
    AISummaryResponse,
    DocumentSummaryRequest,
    MedicalRecordSummaryRequest,
    PrescriptionSummaryRequest,
)
from app.services.ai_assistant_service import (
    chat_with_ai,
    explain_document,
    explain_medical_record,
    explain_prescription,
    summarize_health_timeline,
)

router = APIRouter(
    prefix="/ai",
    tags=["AI Health Assistant"],
)


@router.post(
    "/chat",
    response_model=AIChatResponse,
    summary="Chat with the AI health assistant",
)
def ai_chat(
    chat_request: AIChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return chat_with_ai(db, current_user, chat_request)


@router.post(
    "/prescription-summary",
    response_model=AISummaryResponse,
    summary="Explain a prescription in patient-friendly language",
)
def prescription_summary(
    request: PrescriptionSummaryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return explain_prescription(db, current_user, request.prescription_id)


@router.post(
    "/medical-record-summary",
    response_model=AISummaryResponse,
    summary="Explain a medical record in simple language",
)
def medical_record_summary(
    request: MedicalRecordSummaryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return explain_medical_record(db, current_user, request.medical_record_id)


@router.post(
    "/document-summary",
    response_model=AISummaryResponse,
    summary="Explain an uploaded report",
)
def document_summary(
    request: DocumentSummaryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return explain_document(db, current_user, request.document_id)


@router.get(
    "/health-summary",
    response_model=AISummaryResponse,
    summary="Summarize the visible patient health timeline",
)
def health_summary(
    patient_id: Optional[int] = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return summarize_health_timeline(db, current_user, patient_id=patient_id)
