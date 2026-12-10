from datetime import date, datetime, time, timedelta
from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.crud.appointment import (
    ACTIVE_APPOINTMENT_STATUSES,
    cancel_appointment,
    create_appointment,
    get_appointment,
    has_doctor_conflict,
    has_patient_conflict,
    list_all_appointments,
    list_doctor_appointments,
    list_patient_appointments,
    list_past_appointments,
    list_upcoming_appointments,
    set_appointment_status,
    update_doctor_notes,
)
from app.crud.doctor import get_doctor
from app.crud.patient import get_patient_by_user
from app.models.appointment import (
    Appointment,
    AppointmentStatus,
    CancellationActor,
)
from app.models.doctor import Doctor
from app.models.notification import NotificationPriority, NotificationType
from app.models.user import User, UserRole
from app.services.notification_service import create_notification
from app.schemas.appointment import (
    AppointmentCancel,
    AppointmentCreate,
    AppointmentNotes,
    AvailableSlot,
)


def _current_actor(user: User) -> CancellationActor:
    if user.role == UserRole.PATIENT:
        return CancellationActor.PATIENT
    if user.role == UserRole.DOCTOR:
        return CancellationActor.DOCTOR
    return CancellationActor.ADMIN


def _combined_datetime(appointment_date: date, appointment_time: time) -> datetime:
    return datetime.combine(appointment_date, appointment_time)


def _add_minutes(value: time, minutes: int) -> time:
    return (datetime.combine(date.today(), value) + timedelta(minutes=minutes)).time()


def _doctor_schedule_for_date(doctor: Doctor, appointment_date: date):
    weekday = appointment_date.strftime("%A").upper()

    for schedule_item in doctor.weekly_schedule:
        if schedule_item["day"] == weekday:
            return schedule_item

    return None


def _parse_schedule_time(value: str) -> time:
    return time.fromisoformat(value)


def _ensure_future_slot(appointment_date: date, appointment_start: time) -> None:
    if _combined_datetime(appointment_date, appointment_start) <= datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Appointment must be scheduled in the future",
        )


def _calculate_appointment_end(doctor: Doctor, appointment_start: time) -> time:
    return _add_minutes(appointment_start, doctor.consultation_duration_minutes)


def _validate_doctor_availability(
    doctor: Doctor,
    appointment_date: date,
    appointment_start: time,
    appointment_end: time,
) -> None:
    schedule_item = _doctor_schedule_for_date(doctor, appointment_date)

    if schedule_item is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Doctor is not available on this weekday",
        )

    schedule_start = _parse_schedule_time(schedule_item["start"])
    schedule_end = _parse_schedule_time(schedule_item["end"])

    if appointment_start < schedule_start or appointment_end > schedule_end:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Appointment is outside doctor's working hours",
        )

    cursor = schedule_start
    valid_start_times = set()

    while _add_minutes(cursor, doctor.consultation_duration_minutes) <= schedule_end:
        valid_start_times.add(cursor)
        cursor = _add_minutes(cursor, doctor.consultation_duration_minutes)

    if appointment_start not in valid_start_times:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Appointment start time is not a valid doctor slot",
        )


def _ensure_no_conflicts(
    db: Session,
    patient_id: int,
    doctor_id: int,
    appointment_date: date,
    appointment_start: time,
    appointment_end: time,
) -> None:
    if has_doctor_conflict(
        db,
        doctor_id,
        appointment_date,
        appointment_start,
        appointment_end,
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Doctor already has an appointment at this time",
        )

    if has_patient_conflict(
        db,
        patient_id,
        appointment_date,
        appointment_start,
        appointment_end,
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Patient already has an appointment at this time",
        )


def generate_available_slots(
    db: Session,
    doctor_id: int,
    appointment_date: date,
) -> List[AvailableSlot]:
    doctor = get_doctor(db, doctor_id)

    if doctor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No approved clinician profile is available for this schedule",
        )

    if not doctor.user.is_active or not doctor.user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No approved clinician profile is available for this schedule",
        )

    schedule_item = _doctor_schedule_for_date(doctor, appointment_date)

    if schedule_item is None:
        return []

    slots = []
    cursor = _parse_schedule_time(schedule_item["start"])
    schedule_end = _parse_schedule_time(schedule_item["end"])

    while _add_minutes(cursor, doctor.consultation_duration_minutes) <= schedule_end:
        slot_end = _add_minutes(cursor, doctor.consultation_duration_minutes)

        if (
            _combined_datetime(appointment_date, cursor) > datetime.utcnow()
            and not has_doctor_conflict(
                db,
                doctor.id,
                appointment_date,
                cursor,
                slot_end,
            )
        ):
            slots.append(
                AvailableSlot(
                    doctor_id=doctor.id,
                    appointment_date=appointment_date,
                    start=cursor,
                    end=slot_end,
                )
            )

        cursor = slot_end

    return slots


def book_appointment(
    db: Session,
    current_user: User,
    appointment: AppointmentCreate,
) -> Appointment:
    if current_user.role != UserRole.PATIENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only patients can book appointments",
        )

    patient = get_patient_by_user(db, current_user.id)

    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found",
        )

    doctor = get_doctor(db, appointment.doctor_id)

    if doctor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No approved clinician profile is available for booking",
        )

    if not doctor.user.is_active or not doctor.user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No approved clinician profile is available for booking",
        )

    _ensure_future_slot(appointment.appointment_date, appointment.appointment_start)
    appointment_end = _calculate_appointment_end(doctor, appointment.appointment_start)
    _validate_doctor_availability(
        doctor,
        appointment.appointment_date,
        appointment.appointment_start,
        appointment_end,
    )
    _ensure_no_conflicts(
        db,
        patient.id,
        doctor.id,
        appointment.appointment_date,
        appointment.appointment_start,
        appointment_end,
    )

    created_appointment = create_appointment(db, patient.id, appointment, appointment_end)
    scheduled_for = f"{created_appointment.appointment_date.isoformat()} at {created_appointment.appointment_start.strftime('%H:%M')}"
    create_notification(
        db,
        patient.user_id,
        "Appointment request received",
        f"Your request for {scheduled_for} is pending clinician confirmation.",
        NotificationType.REMINDER,
    )
    create_notification(
        db,
        doctor.user_id,
        "Appointment request needs review",
        f"A patient requested an appointment for {scheduled_for}.",
        NotificationType.ALERT,
        NotificationPriority.HIGH,
    )
    return created_appointment


def get_visible_appointment(
    db: Session,
    current_user: User,
    appointment_id: int,
) -> Appointment:
    appointment = get_appointment(db, appointment_id)

    if appointment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found",
        )

    if current_user.role == UserRole.ADMIN:
        return appointment

    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if patient and appointment.patient_id == patient.id:
            return appointment

    if current_user.role == UserRole.DOCTOR and current_user.doctor_profile:
        if appointment.doctor_id == current_user.doctor_profile.id:
            return appointment

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Not authorized to access this appointment",
    )


def list_my_appointments(db: Session, current_user: User):
    if current_user.role == UserRole.ADMIN:
        return list_all_appointments(db)

    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if patient is None:
            return []
        return list_patient_appointments(db, patient.id)

    if current_user.role == UserRole.DOCTOR and current_user.doctor_profile:
        return list_doctor_appointments(db, current_user.doctor_profile.id)

    return []


def list_my_upcoming_appointments(db: Session, current_user: User):
    appointments = list_upcoming_appointments(db, datetime.utcnow())
    visible_ids = {appointment.id for appointment in list_my_appointments(db, current_user)}
    return [appointment for appointment in appointments if appointment.id in visible_ids]


def list_my_past_appointments(db: Session, current_user: User):
    appointments = list_past_appointments(db, datetime.utcnow())
    visible_ids = {appointment.id for appointment in list_my_appointments(db, current_user)}
    return [appointment for appointment in appointments if appointment.id in visible_ids]


def list_patient_visible_appointments(db: Session, current_user: User):
    if current_user.role == UserRole.ADMIN:
        return list_all_appointments(db)

    if current_user.role != UserRole.PATIENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Patient role required",
        )

    patient = get_patient_by_user(db, current_user.id)
    return list_patient_appointments(db, patient.id) if patient else []


def list_doctor_visible_appointments(db: Session, current_user: User):
    if current_user.role == UserRole.ADMIN:
        return list_all_appointments(db)

    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doctor role required",
        )

    return (
        list_doctor_appointments(db, current_user.doctor_profile.id)
        if current_user.doctor_profile
        else []
    )


def confirm_appointment(
    db: Session,
    current_user: User,
    appointment_id: int,
) -> Appointment:
    appointment = get_visible_appointment(db, current_user, appointment_id)

    if current_user.role not in (UserRole.DOCTOR, UserRole.ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors or admins can confirm appointments",
        )

    if appointment.status != AppointmentStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only pending appointments can be confirmed",
        )

    return set_appointment_status(db, appointment, AppointmentStatus.CONFIRMED)


def complete_appointment(
    db: Session,
    current_user: User,
    appointment_id: int,
) -> Appointment:
    appointment = get_visible_appointment(db, current_user, appointment_id)

    if current_user.role not in (UserRole.DOCTOR, UserRole.ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors or admins can complete appointments",
        )

    if appointment.status == AppointmentStatus.CANCELLED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cancelled appointments cannot be completed",
        )

    return set_appointment_status(db, appointment, AppointmentStatus.COMPLETED)


def add_appointment_notes(
    db: Session,
    current_user: User,
    appointment_id: int,
    notes: AppointmentNotes,
) -> Appointment:
    appointment = get_visible_appointment(db, current_user, appointment_id)

    if current_user.role not in (UserRole.DOCTOR, UserRole.ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors or admins can add appointment notes",
        )

    return update_doctor_notes(db, appointment, notes.doctor_notes)


def cancel_visible_appointment(
    db: Session,
    current_user: User,
    appointment_id: int,
    cancel_request: AppointmentCancel,
) -> Appointment:
    appointment = get_visible_appointment(db, current_user, appointment_id)

    if appointment.status == AppointmentStatus.CANCELLED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Appointment is already cancelled",
        )

    if current_user.role == UserRole.PATIENT:
        if appointment.status not in ACTIVE_APPOINTMENT_STATUSES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only future active appointments can be cancelled by patients",
            )
        if _combined_datetime(
            appointment.appointment_date,
            appointment.appointment_start,
        ) <= datetime.utcnow():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Patients may cancel only future appointments",
            )

    cancelled_appointment = cancel_appointment(
        db,
        appointment,
        cancel_request.cancellation_reason,
        _current_actor(current_user),
    )
    recipient_user_id = (
        cancelled_appointment.doctor.user_id
        if current_user.role == UserRole.PATIENT
        else cancelled_appointment.patient.user_id
    )
    create_notification(
        db,
        recipient_user_id,
        "Appointment cancelled",
        f"An appointment on {cancelled_appointment.appointment_date.isoformat()} at {cancelled_appointment.appointment_start.strftime('%H:%M')} was cancelled.",
        NotificationType.ALERT,
        NotificationPriority.HIGH,
    )
    return cancelled_appointment


def prepare_appointment_intelligence(
    db: Session,
    current_user: User,
    appointment_id: int,
) -> dict:
    appt = get_visible_appointment(db, current_user, appointment_id)
    doc_name = f"Dr. {appt.doctor.user.full_name}" if appt.doctor and appt.doctor.user else "your healthcare specialist"
    specialty = appt.doctor.specialty if appt.doctor else "General Consultation"
    reason = appt.reason or "General Health Follow-up"

    questions = [
        f"What are the most likely causes of my symptoms regarding '{reason}'?",
        "Are there any specific diagnostic tests, blood panels, or imaging studies needed to confirm this?",
        "What are the expected side effects or interactions of any suggested treatments?",
        "What lifestyle, dietary, or posture modifications can support my recovery?",
        "What specific red-flag symptoms should prompt me to contact you or seek urgent emergency evaluation?",
    ]

    documents = [
        "Government Photo ID & ABHA Card / Number",
        "Recent blood reports, CBC, lipid profile, or metabolic panels from the last 6 months",
        "Up-to-date prescription list with current drug dosages and allergy notes",
        "Previous imaging reports (X-rays, MRI, Ultrasound) related to this concern",
    ]

    topics = [
        "Chronological symptom timeline: exact start date, triggers, and severity changes",
        "Home remedies, over-the-counter medications, or previous therapies attempted",
        "Relevant family medical history (cardiovascular, metabolic, or autoimmune conditions)",
        "Goals for consultation and target timeline for symptom improvement",
    ]

    return {
        "appointment_id": appt.id,
        "doctor_name": doc_name,
        "specialty": specialty,
        "reason_for_visit": reason,
        "date": appt.appointment_date.isoformat(),
        "time": appt.appointment_start.strftime("%H:%M"),
        "questions_to_ask": questions,
        "documents_to_bring": documents,
        "topics_to_discuss": topics,
        "disclaimer": "This pre-consultation brief is educational and helps organize your consultation. It does not diagnose medical conditions or prescribe treatments.",
    }

