from datetime import date
from typing import Optional

from sqlalchemy.orm import Query, Session

from app.models.prescription import Prescription, PrescriptionItem
from app.schemas.prescription import PrescriptionCreate, PrescriptionUpdate


def create_prescription(
    db: Session,
    patient_id: int,
    doctor_id: int,
    prescription: PrescriptionCreate,
) -> Prescription:
    db_prescription = Prescription(
        medical_record_id=prescription.medical_record_id,
        patient_id=patient_id,
        doctor_id=doctor_id,
        prescription_date=prescription.prescription_date or date.today(),
        notes=prescription.notes,
        ai_explanation_metadata=prescription.ai_explanation_metadata,
        reminder_metadata=prescription.reminder_metadata,
        interaction_check_metadata=prescription.interaction_check_metadata,
        pharmacy_metadata=prescription.pharmacy_metadata,
        pdf_metadata=prescription.pdf_metadata,
    )
    db_prescription.items = [
        PrescriptionItem(**item.model_dump()) for item in prescription.items
    ]

    db.add(db_prescription)
    db.commit()
    db.refresh(db_prescription)

    return db_prescription


def get_prescription(db: Session, prescription_id: int) -> Prescription:
    return db.query(Prescription).filter(Prescription.id == prescription_id).first()


def get_prescription_by_medical_record(
    db: Session,
    medical_record_id: int,
) -> Prescription:
    return (
        db.query(Prescription)
        .filter(Prescription.medical_record_id == medical_record_id)
        .first()
    )


def update_prescription(
    db: Session,
    db_prescription: Prescription,
    prescription_update: PrescriptionUpdate,
) -> Prescription:
    update_data = prescription_update.model_dump(exclude_unset=True)
    items = update_data.pop("items", None)

    for field, value in update_data.items():
        setattr(db_prescription, field, value)

    if items is not None:
        db_prescription.items = [
            PrescriptionItem(**item_data) for item_data in items
        ]

    db.add(db_prescription)
    db.commit()
    db.refresh(db_prescription)

    return db_prescription


def delete_prescription(db: Session, db_prescription: Prescription) -> None:
    db.delete(db_prescription)
    db.commit()


def prescription_query(db: Session) -> Query:
    return db.query(Prescription)


def apply_prescription_filters(
    query: Query,
    patient_id: Optional[int] = None,
    doctor_id: Optional[int] = None,
    medicine: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> Query:
    if patient_id is not None:
        query = query.filter(Prescription.patient_id == patient_id)

    if doctor_id is not None:
        query = query.filter(Prescription.doctor_id == doctor_id)

    if medicine:
        query = query.filter(
            Prescription.items.any(
                PrescriptionItem.medicine_name.ilike(f"%{medicine}%")
            )
        )

    if date_from is not None:
        query = query.filter(
            Prescription.prescription_date >= date_from
        )

    if date_to is not None:
        query = query.filter(
            Prescription.prescription_date <= date_to
        )

    return query


def list_prescriptions(
    db: Session,
    patient_id: Optional[int] = None,
    doctor_id: Optional[int] = None,
    medicine: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    query = apply_prescription_filters(
        prescription_query(db),
        patient_id=patient_id,
        doctor_id=doctor_id,
        medicine=medicine,
        date_from=date_from,
        date_to=date_to,
    )

    return query.order_by(Prescription.prescription_date.desc()).all()
