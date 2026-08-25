from sqlalchemy.orm import Session

from app.models.patient import Patient
from app.schemas.patient import PatientCreate, PatientUpdate


def create_patient(db: Session, user_id: int, patient: PatientCreate) -> Patient:
    db_patient = Patient(
        user_id=user_id,
        **patient.model_dump(),
    )

    db.add(db_patient)
    db.commit()
    db.refresh(db_patient)

    return db_patient


def get_patient(db: Session, patient_id: int) -> Patient:
    return db.query(Patient).filter(Patient.id == patient_id).first()


def get_patient_by_user(db: Session, user_id: int) -> Patient:
    return db.query(Patient).filter(Patient.user_id == user_id).first()


def update_patient(
    db: Session,
    db_patient: Patient,
    patient_update: PatientUpdate,
) -> Patient:
    update_data = patient_update.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(db_patient, field, value)

    db.add(db_patient)
    db.commit()
    db.refresh(db_patient)

    return db_patient


def delete_patient(db: Session, db_patient: Patient) -> None:
    db.delete(db_patient)
    db.commit()
