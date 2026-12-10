from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.crud.conversation import (
    clear_conversation_messages,
    create_conversation,
    delete_conversation,
    get_conversation,
    list_conversations,
    update_conversation_title,
)
from app.db.database import get_db
from app.models.user import User
from app.schemas.ai_assistant import (
    AIChatRequest,
    AIChatResponse,
    AIConversationCreate,
    AIConversationDetail,
    AIConversationListItem,
    AIConversationMessageItem,
    AIConversationUpdate,
    AISummaryResponse,
    DocumentQuestionRequest,
    DocumentSummaryRequest,
    DrugInteractionCheckRequest,
    DrugInteractionCheckResponse,
    MedicalRecordSummaryRequest,
    PrescriptionSummaryRequest,
)
from app.services.ai_assistant_service import (
    answer_document_question,
    chat_with_ai,
    explain_document,
    explain_medical_record,
    explain_prescription,
    summarize_health_timeline,
)
from app.services.drug_safety_service import evaluate_drug_interactions

router = APIRouter(
    prefix="/ai",
    tags=["AI Health Assistant"],
)


# -------------------------------------------------------------
# AI Conversations Management (Strict User Isolation)
# -------------------------------------------------------------

@router.get(
    "/conversations",
    response_model=List[AIConversationListItem],
    summary="List all persistent conversations for the authenticated user",
)
def get_user_conversations(
    search: Optional[str] = Query(default=None, description="Search term for conversation title"),
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    convs = list_conversations(db, current_user.id, search=search, limit=limit)
    items = []
    for c in convs:
        last_msg = c.messages[-1].content[:60] + "..." if c.messages else None
        items.append(
            AIConversationListItem(
                id=c.id,
                title=c.title,
                created_at=c.created_at,
                updated_at=c.updated_at,
                message_count=len(c.messages),
                last_message_preview=last_msg,
            )
        )
    return items


@router.post(
    "/conversations",
    response_model=AIConversationDetail,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new persistent conversation",
)
def create_new_conversation(
    payload: Optional[AIConversationCreate] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    title = payload.title if payload and payload.title else "New Conversation"
    conv = create_conversation(db, current_user.id, title=title)
    return AIConversationDetail(
        id=conv.id,
        title=conv.title,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
        messages=[],
    )


@router.get(
    "/conversations/{conversation_id}",
    response_model=AIConversationDetail,
    summary="Retrieve conversation details and chronological message history",
)
def get_conversation_detail(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = get_conversation(db, conversation_id, current_user.id)
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found or not owned by authenticated user",
        )
    return AIConversationDetail(
        id=conv.id,
        title=conv.title,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
        messages=[AIConversationMessageItem.model_validate(m) for m in conv.messages],
    )


@router.patch(
    "/conversations/{conversation_id}",
    response_model=AIConversationDetail,
    summary="Rename conversation",
)
def rename_conversation(
    conversation_id: str,
    payload: AIConversationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = get_conversation(db, conversation_id, current_user.id)
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found or not owned by authenticated user",
        )
    updated = update_conversation_title(db, conv, payload.title)
    return AIConversationDetail(
        id=updated.id,
        title=updated.title,
        created_at=updated.created_at,
        updated_at=updated.updated_at,
        messages=[AIConversationMessageItem.model_validate(m) for m in updated.messages],
    )


@router.delete(
    "/conversations/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete conversation and all associated messages",
)
def remove_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = get_conversation(db, conversation_id, current_user.id)
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found or not owned by authenticated user",
        )
    delete_conversation(db, conv)
    return None


@router.post(
    "/conversations/{conversation_id}/clear",
    status_code=status.HTTP_200_OK,
    summary="Clear all messages in a conversation while preserving the conversation",
)
def clear_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = get_conversation(db, conversation_id, current_user.id)
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found or not owned by authenticated user",
        )
    clear_conversation_messages(db, conv)
    return {"message": "Conversation history cleared successfully", "conversation_id": conv.id}


# -------------------------------------------------------------
# AI Chat & Clinical Explanations
# -------------------------------------------------------------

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


@router.post(
    "/document-question",
    response_model=AISummaryResponse,
    summary="Ask a question about a specific uploaded report",
)
def document_question(
    request: DocumentQuestionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return answer_document_question(db, current_user, request.document_id, request.question)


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


@router.post(
    "/check-interactions",
    response_model=DrugInteractionCheckResponse,
    summary="Screen medications for contraindications, drug-drug interactions, and allergy alerts",
)
def check_interactions(
    request: DrugInteractionCheckRequest,
    current_user: User = Depends(get_current_user),
):
    return evaluate_drug_interactions(
        medications=request.medications,
        allergies=request.allergies or [],
    )
