from datetime import date, datetime, time

from sqlalchemy.orm import Session

from app.models.appointment import Appointment, AppointmentStatus
from app.schemas.appointment import AppointmentCreate, AppointmentUpdate


ACTIVE_APPOINTMENT_STATUSES = (
    AppointmentStatus.PENDING,
    AppointmentStatus.CONFIRMED,
    AppointmentStatus.CHECKED_IN,
    AppointmentStatus.IN_PROGRESS,
)


def create_appointment(
    db: Session,
    patient_id: int,
    appointment: AppointmentCreate,
    appointment_end: time,
) -> Appointment:
    db_appointment = Appointment(
        patient_id=patient_id,
        doctor_id=appointment.doctor_id,
        appointment_date=appointment.appointment_date,
        appointment_start=appointment.appointment_start,
        appointment_end=appointment_end,
        meeting_type=appointment.meeting_type,
        reason=appointment.reason,
        symptoms=appointment.symptoms,
    )

    db.add(db_appointment)
    db.commit()
    db.refresh(db_appointment)

    return db_appointment


def get_appointment(db: Session, appointment_id: int) -> Appointment:
    return db.query(Appointment).filter(Appointment.id == appointment_id).first()


def get_appointment_by_number(db: Session, appointment_number: str) -> Appointment:
    return (
        db.query(Appointment)
        .filter(Appointment.appointment_number == appointment_number)
        .first()
    )


def update_appointment(
    db: Session,
    db_appointment: Appointment,
    appointment_update: AppointmentUpdate,
    appointment_end: time = None,
) -> Appointment:
    update_data = appointment_update.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(db_appointment, field, value)

    if appointment_end is not None:
        db_appointment.appointment_end = appointment_end

    db.add(db_appointment)
    db.commit()
    db.refresh(db_appointment)

    return db_appointment


def set_appointment_status(
    db: Session,
    db_appointment: Appointment,
    status: AppointmentStatus,
) -> Appointment:
    db_appointment.status = status
    db.add(db_appointment)
    db.commit()
    db.refresh(db_appointment)

    return db_appointment


def cancel_appointment(
    db: Session,
    db_appointment: Appointment,
    cancellation_reason: str,
    cancelled_by,
) -> Appointment:
    db_appointment.status = AppointmentStatus.CANCELLED
    db_appointment.cancellation_reason = cancellation_reason
    db_appointment.cancelled_at = datetime.utcnow()
    db_appointment.cancelled_by = cancelled_by
    db.add(db_appointment)
    db.commit()
    db.refresh(db_appointment)

    return db_appointment


def update_doctor_notes(
    db: Session,
    db_appointment: Appointment,
    doctor_notes: str,
) -> Appointment:
    db_appointment.doctor_notes = doctor_notes
    db.add(db_appointment)
    db.commit()
    db.refresh(db_appointment)

    return db_appointment


def list_patient_appointments(db: Session, patient_id: int):
    return (
        db.query(Appointment)
        .filter(Appointment.patient_id == patient_id)
        .order_by(Appointment.appointment_date.desc(), Appointment.appointment_start.desc())
        .all()
    )


def list_doctor_appointments(db: Session, doctor_id: int):
    return (
        db.query(Appointment)
        .filter(Appointment.doctor_id == doctor_id)
        .order_by(Appointment.appointment_date.desc(), Appointment.appointment_start.desc())
        .all()
    )


def list_all_appointments(db: Session, skip: int = 0, limit: int = 100):
    return (
        db.query(Appointment)
        .order_by(Appointment.appointment_date.desc(), Appointment.appointment_start.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def list_upcoming_appointments(db: Session, now: datetime):
    return (
        db.query(Appointment)
        .filter(Appointment.status.in_(ACTIVE_APPOINTMENT_STATUSES))
        .filter(
            (Appointment.appointment_date > now.date())
            | (
                (Appointment.appointment_date == now.date())
                & (Appointment.appointment_start >= now.time())
            )
        )
        .order_by(Appointment.appointment_date.asc(), Appointment.appointment_start.asc())
        .all()
    )


def list_past_appointments(db: Session, now: datetime):
    return (
        db.query(Appointment)
        .filter(
            (Appointment.status.in_((AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW)))
            | (Appointment.appointment_date < now.date())
            | (
                (Appointment.appointment_date == now.date())
                & (Appointment.appointment_end < now.time())
            )
        )
        .order_by(Appointment.appointment_date.desc(), Appointment.appointment_start.desc())
        .all()
    )


def has_doctor_conflict(
    db: Session,
    doctor_id: int,
    appointment_date: date,
    appointment_start: time,
    appointment_end: time,
    exclude_appointment_id: int = None,
) -> bool:
    query = (
        db.query(Appointment)
        .filter(Appointment.doctor_id == doctor_id)
        .filter(Appointment.appointment_date == appointment_date)
        .filter(Appointment.status.in_(ACTIVE_APPOINTMENT_STATUSES))
        .filter(Appointment.appointment_start < appointment_end)
        .filter(Appointment.appointment_end > appointment_start)
    )

    if exclude_appointment_id is not None:
        query = query.filter(Appointment.id != exclude_appointment_id)

    return query.first() is not None


def has_patient_conflict(
    db: Session,
    patient_id: int,
    appointment_date: date,
    appointment_start: time,
    appointment_end: time,
    exclude_appointment_id: int = None,
) -> bool:
    query = (
        db.query(Appointment)
        .filter(Appointment.patient_id == patient_id)
        .filter(Appointment.appointment_date == appointment_date)
        .filter(Appointment.status.in_(ACTIVE_APPOINTMENT_STATUSES))
        .filter(Appointment.appointment_start < appointment_end)
        .filter(Appointment.appointment_end > appointment_start)
    )

    if exclude_appointment_id is not None:
        query = query.filter(Appointment.id != exclude_appointment_id)

    return query.first() is not None
