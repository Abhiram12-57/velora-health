from datetime import date, datetime, time
from typing import Optional

from sqlalchemy.orm import Query, Session

from app.models.medical_record import MedicalRecord
from app.schemas.medical_record import MedicalRecordCreate, MedicalRecordUpdate


def create_medical_record(
    db: Session,
    patient_id: int,
    doctor_id: int,
    record: MedicalRecordCreate,
) -> MedicalRecord:
    db_record = MedicalRecord(
        patient_id=patient_id,
        doctor_id=doctor_id,
        **record.model_dump(),
    )

    db.add(db_record)
    db.commit()
    db.refresh(db_record)

    return db_record


def get_medical_record(db: Session, record_id: int) -> MedicalRecord:
    return db.query(MedicalRecord).filter(MedicalRecord.id == record_id).first()


def get_medical_record_by_appointment(
    db: Session,
    appointment_id: int,
) -> MedicalRecord:
    return (
        db.query(MedicalRecord)
        .filter(MedicalRecord.appointment_id == appointment_id)
        .first()
    )


def update_medical_record(
    db: Session,
    db_record: MedicalRecord,
    record_update: MedicalRecordUpdate,
) -> MedicalRecord:
    update_data = record_update.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(db_record, field, value)

    db.add(db_record)
    db.commit()
    db.refresh(db_record)

    return db_record


def medical_record_query(db: Session) -> Query:
    return db.query(MedicalRecord)


def apply_medical_record_filters(
    query: Query,
    patient_id: Optional[int] = None,
    doctor_id: Optional[int] = None,
    diagnosis: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> Query:
    if patient_id is not None:
        query = query.filter(MedicalRecord.patient_id == patient_id)

    if doctor_id is not None:
        query = query.filter(MedicalRecord.doctor_id == doctor_id)

    if diagnosis:
        query = query.filter(MedicalRecord.diagnosis.ilike(f"%{diagnosis}%"))

    if date_from is not None:
        query = query.filter(
            MedicalRecord.created_at >= datetime.combine(date_from, time.min)
        )

    if date_to is not None:
        query = query.filter(
            MedicalRecord.created_at <= datetime.combine(date_to, time.max)
        )

    return query


def list_medical_records(
    db: Session,
    patient_id: Optional[int] = None,
    doctor_id: Optional[int] = None,
    diagnosis: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    query = apply_medical_record_filters(
        medical_record_query(db),
        patient_id=patient_id,
        doctor_id=doctor_id,
        diagnosis=diagnosis,
        date_from=date_from,
        date_to=date_to,
    )

    return query.order_by(MedicalRecord.created_at.desc()).all()
