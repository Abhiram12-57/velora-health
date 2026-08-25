from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.crud.ai_interaction import create_ai_interaction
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
)
from app.services.ai_provider import ensure_disclaimer, get_ai_provider
from app.services.medical_document_service import get_visible_document
from app.services.medical_record_service import get_visible_medical_record
from app.services.prescription_service import get_visible_prescription
from app.services.report_text_extractor import extract_report_text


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
) -> Patient:
    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if patient is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient profile not found",
            )
        if patient_id is not None and patient.id != patient_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients can access only their own AI health context",
            )
        return patient

    if patient_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="patient_id is required for doctors and admins",
        )

    patient = get_patient(db, patient_id)
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found",
        )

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


def _health_context(db: Session, patient: Patient) -> Dict[str, Any]:
    records = list_medical_records(db, patient_id=patient.id)
    prescriptions = list_prescriptions(db, patient_id=patient.id)
    documents = list_medical_documents(db, patient_id=patient.id)
    return {
        "patient": {
            "id": patient.id,
            "name": _patient_name(patient),
            "date_of_birth": patient.date_of_birth.isoformat(),
            "gender": patient.gender,
            "blood_group": patient.blood_group,
            "allergies": patient.allergies,
            "chronic_conditions": patient.chronic_conditions,
        },
        "records": [_record_text(record) for record in records],
        "prescriptions": [_prescription_text(prescription) for prescription in prescriptions],
        "documents": [_document_text(document, document.ai_summary or "") for document in documents],
    }


def _generate_and_log(
    db: Session,
    current_user: User,
    patient_id: Optional[int],
    feature: AIFeature,
    prompt: str,
    context_metadata: Dict[str, Any],
) -> Dict[str, str]:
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
    )
    return AISummaryResponse(
        summary=result["text"],
        provider=result["provider"],
        model=result["model"],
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
    )
    return AISummaryResponse(
        summary=result["text"],
        provider=result["provider"],
        model=result["model"],
        context={"medical_record_id": record.id},
    )


def explain_document(
    db: Session,
    current_user: User,
    document_id: int,
) -> AISummaryResponse:
    document = get_visible_document(db, current_user, document_id)
    extracted_text = extract_report_text(document.storage_path, document.file_type)
    prompt = (
        "Summarize this uploaded report in simple language. Do not diagnose. "
        "If extraction is incomplete, clearly say so.\n"
        f"{_document_text(document, extracted_text)}"
    )
    result = _generate_and_log(
        db,
        current_user,
        document.patient_id,
        AIFeature.DOCUMENT_SUMMARY,
        prompt,
        {"document_id": document.id, "file_type": document.file_type},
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
        patient.id,
        AIFeature.HEALTH_SUMMARY,
        prompt,
        {"patient_id": patient.id},
    )
    return AISummaryResponse(
        summary=result["text"],
        provider=result["provider"],
        model=result["model"],
        context={"patient_id": patient.id},
    )


def chat_with_ai(
    db: Session,
    current_user: User,
    chat_request: AIChatRequest,
) -> AIChatResponse:
    patient = _get_visible_patient(db, current_user, chat_request.patient_id)
    context = _health_context(db, patient)
    prompt = (
        "Answer the user's health question using only the Velora Health context. "
        "Do not diagnose diseases. Do not replace a doctor. Be clear about limits. "
        f"User question: {chat_request.message}\nContext: {context}"
    )
    result = _generate_and_log(
        db,
        current_user,
        patient.id,
        AIFeature.CHAT,
        prompt,
        {"patient_id": patient.id},
    )
    return AIChatResponse(
        message=result["text"],
        provider=result["provider"],
        model=result["model"],
        context={"patient_id": patient.id},
    )
