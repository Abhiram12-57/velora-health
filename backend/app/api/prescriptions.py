from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.prescription import (
    PrescriptionCreate,
    PrescriptionResponse,
    PrescriptionUpdate,
)
from app.services.prescription_service import (
    create_prescription_for_medical_record,
    delete_visible_prescription,
    get_visible_prescription,
    list_doctor_prescriptions,
    list_patient_prescriptions,
    list_visible_prescriptions,
    update_visible_prescription,
)

router = APIRouter(
    tags=["Prescriptions"],
)


@router.post(
    "/prescriptions",
    response_model=PrescriptionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a prescription for a completed medical record",
)
def create_prescription(
    prescription: PrescriptionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_prescription_for_medical_record(db, current_user, prescription)


@router.get(
    "/prescriptions/me",
    response_model=List[PrescriptionResponse],
    summary="List prescriptions visible to the current user",
)
def read_my_prescriptions(
    patient_id: Optional[int] = Query(default=None, gt=0),
    doctor_id: Optional[int] = Query(default=None, gt=0),
    medicine: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_visible_prescriptions(
        db,
        current_user,
        patient_id=patient_id,
        doctor_id=doctor_id,
        medicine=medicine,
        date_from=date_from,
        date_to=date_to,
    )


@router.get(
    "/prescriptions/{prescription_id}",
    response_model=PrescriptionResponse,
    summary="Read one prescription",
)
def read_prescription(
    prescription_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_visible_prescription(db, current_user, prescription_id)


@router.put(
    "/prescriptions/{prescription_id}",
    response_model=PrescriptionResponse,
    summary="Update a prescription",
)
def update_prescription(
    prescription_id: int,
    prescription_update: PrescriptionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_visible_prescription(
        db,
        current_user,
        prescription_id,
        prescription_update,
    )


@router.delete(
    "/prescriptions/{prescription_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a prescription",
)
def delete_prescription(
    prescription_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    delete_visible_prescription(db, current_user, prescription_id)
    return None


@router.get(
    "/patients/{patient_id}/prescriptions",
    response_model=List[PrescriptionResponse],
    summary="List prescriptions for one patient",
)
def read_patient_prescriptions(
    patient_id: int,
    doctor_id: Optional[int] = Query(default=None, gt=0),
    medicine: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_patient_prescriptions(
        db,
        current_user,
        patient_id=patient_id,
        doctor_id=doctor_id,
        medicine=medicine,
        date_from=date_from,
        date_to=date_to,
    )


@router.get(
    "/doctors/{doctor_id}/prescriptions",
    response_model=List[PrescriptionResponse],
    summary="List prescriptions for one doctor",
)
def read_doctor_prescriptions(
    doctor_id: int,
    patient_id: Optional[int] = Query(default=None, gt=0),
    medicine: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_doctor_prescriptions(
        db,
        current_user,
        doctor_id=doctor_id,
        patient_id=patient_id,
        medicine=medicine,
        date_from=date_from,
        date_to=date_to,
    )


@router.get(
    "/prescriptions/schedule",
    summary="List patient medication schedule with status (Active, Completed, Stopped) and reminder architecture",
)
def read_medication_schedule(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from datetime import date, timedelta
    from app.crud.patient import get_patient_by_user
    patient = get_patient_by_user(db, current_user.id)
    if not patient:
        return []

    prescriptions = list_visible_prescriptions(db, current_user, patient_id=patient.id)
    today = date.today()
    schedule = []

    for p in prescriptions:
        doc_name = f"Dr. {p.doctor.user.full_name}" if p.doctor and p.doctor.user else "Attending Clinician"
        for item in p.items:
            start_d = p.prescription_date
            end_d = start_d + timedelta(days=item.duration_days)
            status_str = "Active" if today <= end_d else "Completed"

            freq_lower = item.frequency.lower()
            reminder_times = ["08:00 AM"]
            if "twice" in freq_lower or "2" in freq_lower or "bid" in freq_lower:
                reminder_times = ["08:00 AM", "08:00 PM"]
            elif "thrice" in freq_lower or "3" in freq_lower or "tid" in freq_lower:
                reminder_times = ["08:00 AM", "02:00 PM", "08:00 PM"]
            elif "night" in freq_lower or "bedtime" in freq_lower:
                reminder_times = ["09:00 PM"]

            schedule.append({
                "prescription_id": p.id,
                "item_id": item.id,
                "medication": item.medicine_name,
                "dose": item.dosage,
                "frequency": item.frequency,
                "duration_days": item.duration_days,
                "start_date": start_d.isoformat(),
                "end_date": end_d.isoformat(),
                "prescribing_doctor": doc_name,
                "status": status_str,
                "instructions": item.instructions or "Take as directed by doctor",
                "reminder_times": reminder_times,
            })

    return schedule

