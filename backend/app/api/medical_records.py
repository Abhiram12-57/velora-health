from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.medical_record import (
    MedicalRecordCreate,
    MedicalRecordResponse,
    MedicalRecordUpdate,
)
from app.services.medical_record_service import (
    create_record_for_completed_appointment,
    get_visible_medical_record,
    list_doctor_medical_records,
    list_patient_medical_records,
    list_visible_medical_records,
    update_visible_medical_record,
)

router = APIRouter(
    tags=["Medical Records"],
)

BODY_REGION_SEARCH = {
    "brain": ("brain", "neurolog", "headache", "neurology"),
    "eyes": ("eye", "vision", "ophthalm", "optometr"),
    "ears": ("ear", "hearing", "otology", "audiolog"),
    "sinuses": ("sinus", "nose", "nasal", "ent"),
    "mouth": ("dental", "dentist", "oral", "gum", "tooth", "teeth"),
    "teeth": ("dental", "dentist", "oral", "gum", "tooth", "teeth"),
    "throat": ("throat", "laryn", "pharyn", "ent"),
    "lungs": ("lung", "pulmon", "respirat", "chest"),
    "heart": ("heart", "cardiac", "cardio", "ecg", "blood pressure", "chest", "angina"),
    "liver": ("liver", "hepatic", "hepatology"),
    "stomach": ("stomach", "gastric", "digest", "gastro"),
    "spleen": ("spleen", "splenic"),
    "pancreas": ("pancrea", "diabetes", "endocrin"),
    "intestines": ("intestin", "bowel", "colon", "digest", "gastro"),
    "kidneys": ("kidney", "renal", "urine", "creatinine", "egfr", "urea"),
    "bladder": ("bladder", "urinary", "urine", "urolog"),
    "spine": ("spine", "back", "spinal", "orthop", "vertebr"),
    "shoulders": ("shoulder", "orthop", "joint"),
    "arms": ("arm", "wrist", "hand", "orthop"),
    "elbows": ("elbow", "orthop", "joint"),
    "hips": ("hip", "orthop", "joint"),
    "legs": ("leg", "knee", "orthop", "joint"),
    "ankles-feet": ("ankle", "foot", "feet", "orthop", "joint"),
    "skin": ("skin", "dermat", "rash"),
}


@router.get("/medical-records/body-region/{region}", summary="Search current patient's records for a body region")
def read_body_region_records(
    region: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return only region-matched records/documents for the authenticated patient."""
    from app.crud.patient import get_patient_by_user
    from app.models.appointment import Appointment
    from app.models.medical_document import DocumentCategory, MedicalDocument
    from app.models.medical_record import MedicalRecord
    from app.models.user import UserRole
    from app.schemas.medical_document import MedicalDocumentResponse

    if current_user.role != UserRole.PATIENT:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Patient access is required")
    patient = get_patient_by_user(db, current_user.id)
    if patient is None:
        return {"records": [], "documents": [], "appointments": []}
    terms = BODY_REGION_SEARCH.get(region.strip().lower())
    if terms is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unknown body region")

    record_match = or_(*[
        column.ilike(f"%{term}%")
        for term in terms
        for column in (MedicalRecord.chief_complaint, MedicalRecord.symptoms, MedicalRecord.diagnosis)
    ])
    records = (
        db.query(MedicalRecord)
        .filter(MedicalRecord.patient_id == patient.id, record_match)
        .order_by(MedicalRecord.created_at.desc())
        .limit(50)
        .all()
    )
    appointment_match = or_(*[
        column.ilike(f"%{term}%")
        for term in terms
        for column in (Appointment.reason, Appointment.symptoms)
    ])
    matched_appointment_ids = [record.appointment_id for record in records]
    appointment_filter = [appointment_match]
    if matched_appointment_ids:
        appointment_filter.append(Appointment.id.in_(matched_appointment_ids))
    appointments = (
        db.query(Appointment)
        .filter(Appointment.patient_id == patient.id, or_(*appointment_filter))
        .order_by(Appointment.appointment_date.desc(), Appointment.appointment_start.desc())
        .limit(50)
        .all()
    )
    doc_match = or_(*[
        column.ilike(f"%{term}%")
        for term in terms
        for column in (MedicalDocument.original_filename, MedicalDocument.description)
    ])
    matched_record_ids = [record.id for record in records]
    document_filter = [doc_match]
    if matched_record_ids:
        document_filter.append(MedicalDocument.medical_record_id.in_(matched_record_ids))
    if region.strip().lower() in {"heart", "kidneys", "liver", "pancreas"}:
        document_filter.append(MedicalDocument.document_category == DocumentCategory.BLOOD_REPORT)
    documents = (
        db.query(MedicalDocument)
        .filter(MedicalDocument.patient_id == patient.id, or_(*document_filter))
        .order_by(MedicalDocument.upload_date.desc())
        .limit(50)
        .all()
    )
    return {
        "records": [MedicalRecordResponse.model_validate(item).model_dump(mode="json") for item in records],
        "documents": [MedicalDocumentResponse.model_validate(item).model_dump(mode="json") for item in documents],
        "appointments": [
            {
                "id": item.id,
                "appointment_date": item.appointment_date.isoformat(),
                "status": item.status.value,
                "reason": item.reason,
                "symptoms": item.symptoms,
            }
            for item in appointments
        ],
    }


@router.post(
    "/medical-records",
    response_model=MedicalRecordResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a medical record for a completed appointment",
)
def create_medical_record(
    record: MedicalRecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_record_for_completed_appointment(db, current_user, record)


@router.get(
    "/medical-records/me",
    response_model=List[MedicalRecordResponse],
    summary="List medical records visible to the current user",
)
def read_my_medical_records(
    patient_id: Optional[int] = Query(default=None, gt=0),
    doctor_id: Optional[int] = Query(default=None, gt=0),
    diagnosis: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_visible_medical_records(
        db,
        current_user,
        patient_id=patient_id,
        doctor_id=doctor_id,
        diagnosis=diagnosis,
        date_from=date_from,
        date_to=date_to,
    )


@router.get(
    "/medical-records/{record_id}",
    response_model=MedicalRecordResponse,
    summary="Read one medical record",
)
def read_medical_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_visible_medical_record(db, current_user, record_id)


@router.put(
    "/medical-records/{record_id}",
    response_model=MedicalRecordResponse,
    summary="Update a medical record",
)
def update_medical_record(
    record_id: int,
    record_update: MedicalRecordUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_visible_medical_record(db, current_user, record_id, record_update)


@router.get(
    "/patients/{patient_id}/medical-records",
    response_model=List[MedicalRecordResponse],
    summary="List medical records for one patient",
)
def read_patient_medical_records(
    patient_id: int,
    diagnosis: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_patient_medical_records(
        db,
        current_user,
        patient_id=patient_id,
        diagnosis=diagnosis,
        date_from=date_from,
        date_to=date_to,
    )


@router.get(
    "/doctors/{doctor_id}/medical-records",
    response_model=List[MedicalRecordResponse],
    summary="List medical records for one doctor",
)
def read_doctor_medical_records(
    doctor_id: int,
    patient_id: Optional[int] = Query(default=None, gt=0),
    diagnosis: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_doctor_medical_records(
        db,
        current_user,
        doctor_id=doctor_id,
        patient_id=patient_id,
        diagnosis=diagnosis,
        date_from=date_from,
        date_to=date_to,
    )


@router.get(
    "/medical-records/lab-results",
    summary="List structured laboratory test observations with historical tracking and trend comparisons",
)
def read_lab_results(
    patient_id: Optional[int] = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    import re
    from app.models.user import UserRole
    from app.crud.patient import get_patient_by_user
    from app.crud.medical_document import list_medical_documents
    from app.services.report_text_extractor import extract_report_text

    target_pid = patient_id
    if current_user.role == UserRole.PATIENT:
        p = get_patient_by_user(db, current_user.id)
        if not p:
            return []
        target_pid = p.id
    elif target_pid is None:
        return []

    docs = list_medical_documents(db, patient_id=target_pid)
    observations = []

    for doc in docs:
        text = extract_report_text(doc.storage_path, doc.file_type) or doc.description or ""
        doc_date = doc.created_at.strftime("%Y-%m-%d")

        matches = re.finditer(
            r"([A-Za-z0-9\s\-\(\)\/]+?)\s*[:=]\s*(\d+(?:\.\d+)?)\s*([A-Za-z/%]+)?(?:\s*\(Reference:\s*([^\)]+)\))?",
            text,
            re.IGNORECASE,
        )
        for m in matches:
            test_name = m.group(1).strip()
            if len(test_name) < 2 or len(test_name) > 40 or test_name.lower() in ["page", "date", "time", "doctor", "phone", "id"]:
                continue
            val = float(m.group(2))
            unit = m.group(3).strip() if m.group(3) else "units"
            ref_range = m.group(4).strip() if m.group(4) else "Standard Range"

            observations.append({
                "test": test_name,
                "result": val,
                "unit": unit,
                "reference_range": ref_range,
                "date": doc_date,
                "document_id": doc.id,
            })

    grouped = {}
    for obs in observations:
        t_key = obs["test"].lower()
        if t_key not in grouped:
            grouped[t_key] = {
                "test_name": obs["test"],
                "unit": obs["unit"],
                "reference_range": obs["reference_range"],
                "history": [],
            }
        grouped[t_key]["history"].append({
            "result": obs["result"],
            "date": obs["date"],
            "document_id": obs["document_id"],
        })

    results = []
    for k, v in grouped.items():
        v["history"].sort(key=lambda x: x["date"])
        has_trend = len(v["history"]) >= 2
        trend_direction = "stable"
        if has_trend:
            first_val = v["history"][0]["result"]
            last_val = v["history"][-1]["result"]
            if last_val > first_val * 1.03:
                trend_direction = "rising"
            elif last_val < first_val * 0.97:
                trend_direction = "declining"

        results.append({
            "test": v["test_name"],
            "unit": v["unit"],
            "reference_range": v["reference_range"],
            "latest_result": v["history"][-1]["result"],
            "latest_date": v["history"][-1]["date"],
            "history": v["history"],
            "has_trend": has_trend,
            "trend_direction": trend_direction if has_trend else "insufficient_data",
        })

    return results

