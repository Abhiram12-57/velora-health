from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.dependencies import require_patient_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.patient import PatientCreate, PatientResponse, PatientUpdate
from app.services.patient_service import (
    create_current_patient_profile,
    delete_current_patient_profile,
    get_current_patient_profile,
    update_current_patient_profile,
)

router = APIRouter(
    prefix="/patients",
    tags=["Patients"],
)


@router.post(
    "",
    response_model=PatientResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_patient_profile(
    patient: PatientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return create_current_patient_profile(db, current_user, patient)


@router.get(
    "/me",
    response_model=PatientResponse,
)
def read_patient_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return get_current_patient_profile(db, current_user)


@router.put(
    "/me",
    response_model=PatientResponse,
)
def update_patient_profile(
    patient_update: PatientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return update_current_patient_profile(db, current_user, patient_update)


@router.delete(
    "/me",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_patient_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    delete_current_patient_profile(db, current_user)
    return None


@router.get(
    "/me/export",
    summary="Export all patient health records, documents, and profile data in a comprehensive GDPR/ABDM-compatible archive",
)
def export_my_health_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    from datetime import datetime
    from app.crud.patient import get_patient_by_user
    from app.crud.medical_record import list_medical_records
    from app.crud.prescription import list_prescriptions
    from app.crud.medical_document import list_medical_documents
    from app.models.abdm import AbdmPatientLink, AbdmRecordReference

    patient = get_patient_by_user(db, current_user.id)
    if not patient:
        return {"error": "Patient profile not found"}

    records = list_medical_records(db, patient_id=patient.id)
    prescriptions = list_prescriptions(db, patient_id=patient.id)
    docs = list_medical_documents(db, patient_id=patient.id)

    abdm_link = db.query(AbdmPatientLink).filter(AbdmPatientLink.patient_id == patient.id).first()
    abdm_records = db.query(AbdmRecordReference).filter(AbdmRecordReference.patient_id == patient.id).all()

    return {
        "export_metadata": {
            "exported_at": datetime.utcnow().isoformat(),
            "patient_name": f"{patient.first_name} {patient.last_name}",
            "user_email": current_user.email,
            "data_standards": "ABDM-Ready & FHIR R4 Compatible",
        },
        "profile": {
            "first_name": patient.first_name,
            "last_name": patient.last_name,
            "date_of_birth": patient.date_of_birth.isoformat() if patient.date_of_birth else None,
            "gender": patient.gender,
            "blood_group": patient.blood_group,
            "allergies": patient.allergies,
            "chronic_conditions": patient.chronic_conditions,
            "emergency_contact": patient.emergency_contact_phone,
        },
        "abdm_linkage": {
            "is_connected": abdm_link.is_connected if abdm_link else False,
            "abha_number": abdm_link.abha_number if abdm_link else None,
            "abha_address": abdm_link.abha_address if abdm_link else None,
        },
        "medical_records": [
            {
                "id": r.id,
                "date": r.created_at.isoformat(),
                "chief_complaint": r.chief_complaint,
                "diagnosis": r.diagnosis,
                "treatment_plan": r.treatment_plan,
            }
            for r in records
        ],
        "prescriptions": [
            {
                "id": p.id,
                "date": p.prescription_date.isoformat(),
                "notes": p.notes,
                "items": [
                    {
                        "medicine": i.medicine_name,
                        "dosage": i.dosage,
                        "frequency": i.frequency,
                        "duration_days": i.duration_days,
                    }
                    for i in p.items
                ],
            }
            for p in prescriptions
        ],
        "documents": [
            {
                "id": d.id,
                "filename": d.original_filename,
                "category": d.document_category.value if d.document_category else "REPORT",
                "uploaded_at": d.created_at.isoformat(),
                "ai_summary": d.ai_summary,
            }
            for d in docs
        ],
        "external_abdm_records": [
            {
                "source_facility": ar.source_facility,
                "record_type": ar.record_type,
                "record_date": ar.record_date.isoformat() if ar.record_date else None,
                "external_id": ar.external_identifier,
                "summary": ar.summary_text,
            }
            for ar in abdm_records
        ],
    }

