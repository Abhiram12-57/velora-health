from sqlalchemy.orm import Session

from app.models.doctor import Doctor
from app.models.user import User
from app.schemas.doctor import DoctorCreate, DoctorUpdate


def create_doctor(db: Session, user_id: int, doctor: DoctorCreate) -> Doctor:
    db_doctor = Doctor(
        user_id=user_id,
        **doctor.model_dump(mode="json"),
    )

    db.add(db_doctor)
    db.commit()
    db.refresh(db_doctor)

    return db_doctor


def get_doctor(db: Session, doctor_id: int) -> Doctor:
    return db.query(Doctor).filter(Doctor.id == doctor_id).first()


def get_doctor_by_user(db: Session, user_id: int) -> Doctor:
    return db.query(Doctor).filter(Doctor.user_id == user_id).first()


def get_doctor_by_license_number(db: Session, license_number: str) -> Doctor:
    return (
        db.query(Doctor)
        .filter(Doctor.medical_license_number == license_number)
        .first()
    )


def update_doctor(
    db: Session,
    db_doctor: Doctor,
    doctor_update: DoctorUpdate,
) -> Doctor:
    update_data = doctor_update.model_dump(exclude_unset=True, mode="json")

    for field, value in update_data.items():
        setattr(db_doctor, field, value)

    db.add(db_doctor)
    db.commit()
    db.refresh(db_doctor)

    return db_doctor


def delete_doctor(db: Session, db_doctor: Doctor) -> None:
    db.delete(db_doctor)
    db.commit()


def list_doctors(db: Session, skip: int = 0, limit: int = 100):
    return (
        db.query(Doctor)
        .join(User, Doctor.user_id == User.id)
        .filter(User.is_active.is_(True), User.is_verified.is_(True))
        .order_by(Doctor.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def search_doctors_by_specialization(
    db: Session,
    specialization: str,
    skip: int = 0,
    limit: int = 100,
):
    return (
        db.query(Doctor)
        .join(User, Doctor.user_id == User.id)
        .filter(User.is_active.is_(True), User.is_verified.is_(True))
        .filter(Doctor.specialization.ilike(f"%{specialization}%"))
        .offset(skip)
        .limit(limit)
        .all()
    )
