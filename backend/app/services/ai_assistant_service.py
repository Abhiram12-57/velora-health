from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.crud.ai_interaction import create_ai_interaction
from app.crud.conversation import (
    append_message,
    create_conversation,
    get_conversation,
    get_conversation_context_messages,
)
from app.crud.medical_document import list_medical_documents
from app.crud.medical_record import list_medical_records
from app.crud.patient import get_patient, get_patient_by_user
from app.crud.prescription import list_prescriptions
from app.models.ai_interaction import AIFeature
from app.models.medical_document import MedicalDocument
from app.models.medical_record import MedicalRecord
from app.models.patient import Patient
from app.models.prescription import Prescription
from app.models.user import User, UserRole
from app.schemas.ai_assistant import (
    AIChatRequest,
    AIChatResponse,
    AISummaryResponse,
    SAFETY_NOTICE,
    DISCLAIMER,
)
from app.services.ai_provider import AIProviderError, ensure_disclaimer, get_ai_provider
from app.services.medical_document_service import get_visible_document
from app.services.medical_knowledge_service import query_document_locally, search_knowledge_base
from app.services.medical_record_service import get_visible_medical_record
from app.services.prescription_service import get_visible_prescription
from app.services.report_text_extractor import extract_report_text, validate_extracted_text


def _patient_name(patient: Patient) -> str:
    return f"{patient.first_name} {patient.last_name}"


def _doctor_can_access_patient(db: Session, current_user: User, patient_id: int) -> bool:
    if current_user.doctor_profile is None:
        return False
    return (
        db.query(MedicalRecord)
        .filter(MedicalRecord.patient_id == patient_id)
        .filter(MedicalRecord.doctor_id == current_user.doctor_profile.id)
        .first()
        is not None
    )


def _get_visible_patient(
    db: Session,
    current_user: User,
    patient_id: Optional[int] = None,
) -> Optional[Patient]:
    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if patient is None:
            return None
        if patient_id is not None and patient.id != patient_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients can access only their own AI health context",
            )
        return patient

    if patient_id is None:
        return None

    patient = get_patient(db, patient_id)
    if patient is None:
        return None

    if current_user.role == UserRole.ADMIN:
        return patient

    if current_user.role == UserRole.DOCTOR and _doctor_can_access_patient(
        db,
        current_user,
        patient_id,
    ):
        return patient

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Not authorized to access this patient's AI health context",
    )


def _prescription_text(prescription: Prescription) -> str:
    items = [
        (
            f"{item.medicine_name}: {item.dosage}, {item.frequency}, "
            f"{item.duration_days} days, quantity {item.quantity}. "
            f"Instructions: {item.instructions or 'None'}"
        )
        for item in prescription.items
    ]
    return (
        f"Prescription date: {prescription.prescription_date}. "
        f"Notes: {prescription.notes or 'None'}. Medicines: {'; '.join(items)}"
    )


def _record_text(record: MedicalRecord) -> str:
    return (
        f"Chief complaint: {record.chief_complaint}. "
        f"Symptoms: {record.symptoms or 'None'}. "
        f"Diagnosis recorded by clinician: {record.diagnosis}. "
        f"Treatment plan: {record.treatment_plan}. "
        f"Medications: {record.medications or 'None'}. "
        f"Doctor notes: {record.doctor_notes or 'None'}."
    )


def _document_text(document: MedicalDocument, extracted_text: str = "") -> str:
    return (
        f"Document category: {document.document_category.value}. "
        f"Original filename: {document.original_filename}. "
        f"Description: {document.description or 'None'}. "
        f"Extracted text: {extracted_text or 'None'}."
    )


def _health_context(db: Session, patient: Optional[Patient]) -> Dict[str, Any]:
    if not patient:
        return {"records": [], "prescriptions": [], "documents": [], "abdm_external_records": []}

    records = list_medical_records(db, patient_id=patient.id)
    prescriptions = list_prescriptions(db, patient_id=patient.id)
    documents = list_medical_documents(db, patient_id=patient.id)

    # Permitted ABDM-linked external records with provenance
    from app.models.abdm import AbdmRecordReference
    abdm_records = (
        db.query(AbdmRecordReference)
        .filter(AbdmRecordReference.patient_id == patient.id)
        .order_by(AbdmRecordReference.record_date.desc())
        .limit(5)
        .all()
    )
    abdm_entries = [
        f"[External Source: ABDM via {r.source_facility} | ID: {r.external_identifier}] "
        f"{r.record_type} on {r.record_date.strftime('%Y-%m-%d') if r.record_date else 'Unknown'}: {r.summary_text or 'Structured clinical document'}"
        for r in abdm_records
    ]

    return {
        "patient": {
            "id": patient.id,
            "name": _patient_name(patient),
            "date_of_birth": patient.date_of_birth.isoformat() if patient.date_of_birth else None,
            "gender": patient.gender,
            "blood_group": patient.blood_group,
            "allergies": patient.allergies,
            "chronic_conditions": patient.chronic_conditions,
        },
        "records": [_record_text(record) for record in records],
        "prescriptions": [_prescription_text(prescription) for prescription in prescriptions],
        "documents": [_document_text(document, document.ai_summary or "") for document in documents],
        "abdm_external_records": abdm_entries,
    }


def _generate_and_log(
    db: Session,
    current_user: User,
    patient_id: Optional[int],
    feature: AIFeature,
    prompt: str,
    context_metadata: Dict[str, Any],
    user_query: Optional[str] = None,
) -> Dict[str, str]:
    query_to_search = user_query if user_query else prompt
    kb_match = search_knowledge_base(query_to_search)

    try:
        provider = get_ai_provider()
        response = ensure_disclaimer(provider.generate(prompt))
        create_ai_interaction(
            db,
            user_id=current_user.id,
            patient_id=patient_id,
            feature=feature,
            provider=provider.name,
            model=provider.model,
            prompt=prompt,
            response=response,
            context_metadata=context_metadata,
        )
        return {
            "text": response,
            "provider": provider.name,
            "model": provider.model,
            "source": "velora_external_ai",
        }
    except AIProviderError as provider_error:
        # Never disguise an OpenAI/Gemini outage as a successful local AI answer.
        # A local knowledge-base answer remains available only when auto mode has
        # no configured external provider.
        if provider_error.provider != "none" or settings.ai_provider.lower() in {"openai", "gemini"}:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=provider_error.message,
            ) from provider_error
        # No external key is configured in auto mode; use the local knowledge base.
        kb_match = search_knowledge_base(query_to_search)
    except Exception:
        # Unexpected local failures retain the safe knowledge-base fallback.
        kb_match = search_knowledge_base(query_to_search)

    # Fallback to local clinical knowledge base only when no external provider
    # is configured in auto mode, or an unexpected local error occurred.
    if kb_match:
        kb_resp = f"{kb_match['text']}\n\n_{kb_match['disclaimer']}_"
        create_ai_interaction(
            db,
            user_id=current_user.id,
            patient_id=patient_id,
            feature=feature,
            provider="Velora Health Knowledge Base",
            model="velora_kb_v1",
            prompt=prompt,
            response=kb_resp,
            context_metadata=context_metadata,
        )
        return {
            "text": kb_resp,
            "provider": "Velora Health Knowledge Base",
            "model": "velora_kb_v1",
            "source": "velora_local_kb",
        }

    # Do not fill gaps with fabricated answers or provider recommendations.
    default_text = ensure_disclaimer(
        "I don't have enough information in the available health guidance or your authorized records to answer that reliably. "
        "Try a more specific question, review the original report, or ask your healthcare professional. "
        "For an emergency, contact local emergency services."
    )
    create_ai_interaction(
        db,
        user_id=current_user.id,
        patient_id=patient_id,
        feature=feature,
        provider="Velora Health Knowledge Base",
        model="velora_kb_v1",
        prompt=prompt,
        response=default_text,
        context_metadata=context_metadata,
    )
    return {
        "text": default_text,
        "provider": "Velora Health Knowledge Base",
        "model": "velora_kb_v1",
        "source": "velora_local_kb",
    }


def explain_prescription(
    db: Session,
    current_user: User,
    prescription_id: int,
) -> AISummaryResponse:
    prescription = get_visible_prescription(db, current_user, prescription_id)
    prompt = (
        "Explain this prescription in simple, patient-friendly language. "
        "Do not diagnose. Explain what the medicine schedule means and remind "
        "the patient to follow their clinician's instructions.\n"
        f"{_prescription_text(prescription)}"
    )
    result = _generate_and_log(
        db,
        current_user,
        prescription.patient_id,
        AIFeature.PRESCRIPTION_SUMMARY,
        prompt,
        {"prescription_id": prescription.id},
        user_query="prescription medicine explanation",
    )
    return AISummaryResponse(
        summary=result["text"],
        provider=result["provider"],
        model=result["model"],
        source=result.get("source", "velora_doc_service"),
        context={"prescription_id": prescription.id},
    )


def explain_medical_record(
    db: Session,
    current_user: User,
    medical_record_id: int,
) -> AISummaryResponse:
    record = get_visible_medical_record(db, current_user, medical_record_id)
    prompt = (
        "Summarize this medical record in plain language. Do not diagnose or "
        "replace a doctor. Explain only what is documented.\n"
        f"{_record_text(record)}"
    )
    result = _generate_and_log(
        db,
        current_user,
        record.patient_id,
        AIFeature.MEDICAL_RECORD_SUMMARY,
        prompt,
        {"medical_record_id": record.id},
        user_query=record.chief_complaint or record.diagnosis,
    )
    return AISummaryResponse(
        summary=result["text"],
        provider=result["provider"],
        model=result["model"],
        source=result.get("source", "velora_doc_service"),
        context={"medical_record_id": record.id},
    )


def explain_document(
    db: Session,
    current_user: User,
    document_id: int,
) -> AISummaryResponse:
    document = get_visible_document(db, current_user, document_id)
    extracted_text = extract_report_text(document.storage_path, document.file_type)

    # Strict OCR Validation: halt if unreadable and no valid description
    if not validate_extracted_text(extracted_text):
        if document.description and len(document.description.strip()) >= 5:
            cat_str = str(getattr(document.document_category, "value", document.document_category))
            extracted_text = f"Document Category: {cat_str}. Description: {document.description}"
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="We couldn't reliably read this document. Please upload a clearer image or PDF.",
            )

    prompt = (
        "Analyze the following medical document and generate a structured, patient-friendly summary.\n"
        "STRICT SAFETY & ACCURACY RULES:\n"
        "1. Base your summary ONLY on information explicitly stated in the extracted report text or document metadata.\n"
        "2. Do NOT invent diagnoses, medications, test values, symptoms, or medical history.\n"
        "3. If a section or value is not present in the document, explicitly write 'Not mentioned in the document.'\n"
        "4. For laboratory values, PRESERVE the exact numbers and units (e.g. 'Hemoglobin: 11.2 g/dL'). Do not alter units or round numbers.\n"
        "5. For abnormal lab results, include the test name, exact value, reference range (if present), and whether the report flags it as high or low. Do NOT diagnose the patient.\n"
        "6. Include only recommendations or follow-up steps explicitly written in the document.\n\n"
        "Format the output into these clean Markdown headings:\n"
        "### Overview\n"
        "<Brief plain-language overview of what this report contains>\n\n"
        "### Key Findings\n"
        "• <Key finding 1>\n"
        "• <Key finding 2>\n\n"
        "### Laboratory & Clinical Results\n"
        "| Test Name | Result | Unit | Reference Range | Status |\n"
        "|---|---|---|---|---|\n"
        "<List test rows, or state 'Not mentioned in the document.'>\n\n"
        "### Abnormal Results\n"
        "• <Abnormal finding with value or 'Not mentioned in the document.'>\n\n"
        "### Medications Mentioned\n"
        "• <Medication or 'Not mentioned in the document.'>\n\n"
        "### Recommendations Mentioned in Document\n"
        "• <Explicit recommendation or 'Not mentioned in the document.'>\n\n"
        "### Important Dates\n"
        "• <Dates mentioned or 'Not mentioned in the document.'>\n\n"
        "### Questions to Discuss With Your Doctor\n"
        "• <Relevant question 1 based on findings>\n\n"
        f"Extracted Report Text:\n{extracted_text}"
    )

    result = _generate_and_log(
        db,
        current_user,
        document.patient_id,
        AIFeature.DOCUMENT_SUMMARY,
        prompt,
        {"document_id": document.id, "file_type": document.file_type},
        user_query=document.description or document.document_category.value,
    )

    document.is_ai_processed = True
    document.ai_summary = result["text"]
    db.add(document)
    db.commit()
    db.refresh(document)

    return AISummaryResponse(
        summary=result["text"],
        provider=result["provider"],
        model=result["model"],
        source=result.get("source", "velora_doc_service"),
        context={"document_id": document.id, "file_type": document.file_type},
    )


def summarize_health_timeline(
    db: Session,
    current_user: User,
    patient_id: Optional[int] = None,
) -> AISummaryResponse:
    patient = _get_visible_patient(db, current_user, patient_id)
    context = _health_context(db, patient)
    prompt = (
        "Create a concise health timeline summary covering visits, clinician-recorded "
        "diagnoses, prescriptions, and uploaded reports. Do not diagnose or provide "
        "treatment instructions.\n"
        f"Context: {context}"
    )
    result = _generate_and_log(
        db,
        current_user,
        patient.id if patient else None,
        AIFeature.HEALTH_SUMMARY,
        prompt,
        {"patient_id": patient.id if patient else None},
        user_query="health timeline overview",
    )
    return AISummaryResponse(
        summary=result["text"],
        provider=result["provider"],
        model=result["model"],
        source=result.get("source", "velora_doc_service"),
        context={"patient_id": patient.id if patient else None},
    )


def chat_with_ai(
    db: Session,
    current_user: User,
    chat_request: AIChatRequest,
) -> AIChatResponse:
    # 1. Resolve patient context: strictly enforce authorization if patient_id is passed,
    # otherwise gracefully allow general educational questions even without a patient profile.
    patient = None
    if chat_request.patient_id is not None:
        patient = _get_visible_patient(db, current_user, chat_request.patient_id)
    elif current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)

    # Personal records are shared with the configured model only after an
    # explicit per-message opt-in from the chat UI.
    context = _health_context(db, patient) if chat_request.include_health_context else {
        "patient_records": "Not shared; the user has not opted in.",
    }


    # 2. Conversation Persistence & Multi-turn context loading
    conv = None
    if chat_request.conversation_id:
        conv = get_conversation(db, chat_request.conversation_id, current_user.id)
    if not conv:
        conv = create_conversation(
            db,
            current_user.id,
            conversation_id=chat_request.conversation_id,
        )

    # Retrieve prior dialogue turns for context understanding
    prior_messages = get_conversation_context_messages(db, conv.id, current_user.id, limit=6)
    history_lines = []
    prior_user_turns = []
    for m in prior_messages:
        role_label = "User" if m.role == "user" else "Assistant"
        history_lines.append(f"{role_label}: {m.content}")
        if m.role == "user":
            prior_user_turns.append(m.content)

    # Save user message to database
    append_message(db, conv.id, current_user.id, role="user", content=chat_request.message)

    # Build contextual search query for knowledge base matching
    # E.g., Turn 1: "My knee hurts" -> Turn 2: "Yesterday after football" -> Combined: "My knee hurts Yesterday after football"
    combined_query = (
        f"{prior_user_turns[-1]} {chat_request.message}".strip()
        if prior_user_turns
        else chat_request.message
    )

    history_block = "\n".join(history_lines) if history_lines else "None"
    prompt = (
        "You are Velora Health's intelligent AI health assistant.\n"
        "Guidelines:\n"
        "- Answer the user's health question with clinical accuracy, empathy, and responsibility.\n"
        "- Maintain conversational context across multiple turns.\n"
        "- Do NOT diagnose conditions or prescribe medications.\n"
        "- Emphasize lifestyle, educational understanding, and when to seek medical evaluation.\n\n"
        f"Prior Conversation:\n{history_block}\n\n"
        f"User Query: {chat_request.message}\n"
        f"Patient Context: {context}"
    )

    result = _generate_and_log(
        db,
        current_user,
        patient.id if patient else None,
        AIFeature.CHAT,
        prompt,
        {"patient_id": patient.id if patient else None, "conversation_id": conv.id},
        user_query=combined_query,
    )

    source = result.get("source", "velora_local_kb")

    # Persist assistant response to database
    append_message(
        db,
        conv.id,
        current_user.id,
        role="assistant",
        content=result["text"],
        provider=result["provider"],
        model=result["model"],
        source=source,
        safety_notice=SAFETY_NOTICE,
    )

    return AIChatResponse(
        message=result["text"],
        provider=result["provider"],
        source=source,
        conversation_id=conv.id,
        safety_notice=SAFETY_NOTICE,
        created_at=datetime.utcnow().isoformat(),
        model=result["model"],
        context={"patient_id": patient.id if patient else None},
    )


def answer_document_question(
    db: Session,
    current_user: User,
    document_id: int,
    question: str,
) -> AISummaryResponse:
    document = get_visible_document(db, current_user, document_id)
    extracted_text = extract_report_text(document.storage_path, document.file_type)

    if not validate_extracted_text(extracted_text):
        if document.description and len(document.description.strip()) >= 5:
            cat_str = str(getattr(document.document_category, "value", document.document_category))
            extracted_text = f"Document Category: {cat_str}. Description: {document.description}"
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="We couldn't reliably read this document. Please upload a clearer image or PDF.",
            )

    local_ans = query_document_locally(extracted_text, question)

    try:
        provider = get_ai_provider()
        prompt = (
            "You are answering a specific question about an uploaded medical document.\n"
            "STRICT ACCURACY RULES:\n"
            "1. Base your answer ONLY on information explicitly stated in the extracted report text.\n"
            "2. Preserve exact values, units, and decimal numbers (e.g. 'Hemoglobin: 11.2 g/dL').\n"
            "3. If the requested information is absent or not mentioned in the document, answer strictly:\n"
            "'That information is not mentioned in this document.'\n\n"
            f"User Question: {question}\n\n"
            f"Extracted Document Text:\n{extracted_text}"
        )
        response = ensure_disclaimer(provider.generate(prompt))
        return AISummaryResponse(
            summary=response,
            provider=provider.name,
            model=provider.model,
            source="velora_doc_grounding",
            context={"document_id": document.id, "question": question},
        )
    except Exception:
        return AISummaryResponse(
            summary=ensure_disclaimer(local_ans),
            provider="Local Document Retrieval Engine",
            model="velora_doc_qa_v1",
            source="velora_local_doc_qa",
            context={"document_id": document.id, "question": question},
        )
