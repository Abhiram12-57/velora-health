from datetime import date
from typing import List

from fastapi import APIRouter, Body, Depends, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.appointment import (
    AppointmentCancel,
    AppointmentCreate,
    AppointmentNotes,
    AppointmentPreparationResponse,
    AppointmentResponse,
    AvailableSlotsResponse,
)

from app.services.appointment_service import (
    add_appointment_notes,
    book_appointment,
    cancel_visible_appointment,
    complete_appointment,
    confirm_appointment,
    generate_available_slots,
    get_visible_appointment,
    list_doctor_visible_appointments,
    list_my_appointments,
    list_my_past_appointments,
    list_my_upcoming_appointments,
    list_patient_visible_appointments,
)

router = APIRouter(
    tags=["Appointments"],
)


@router.post(
    "/appointments",
    response_model=AppointmentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Book an appointment",
)
def create_appointment(
    appointment: AppointmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return book_appointment(db, current_user, appointment)


@router.get(
    "/appointments/me",
    response_model=List[AppointmentResponse],
    summary="List appointments visible to the current user",
)
def read_my_appointments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_my_appointments(db, current_user)


@router.get(
    "/appointments/upcoming",
    response_model=List[AppointmentResponse],
    summary="List upcoming appointments visible to the current user",
)
def read_upcoming_appointments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_my_upcoming_appointments(db, current_user)


@router.get(
    "/appointments/history",
    response_model=List[AppointmentResponse],
    summary="List past and cancelled appointments visible to the current user",
)
def read_appointment_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_my_past_appointments(db, current_user)


@router.get(
    "/appointments/{appointment_id}",
    response_model=AppointmentResponse,
    summary="Read one appointment",
)
def read_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_visible_appointment(db, current_user, appointment_id)


@router.patch(
    "/appointments/{appointment_id}/confirm",
    response_model=AppointmentResponse,
    summary="Confirm an appointment",
)
def confirm_existing_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return confirm_appointment(db, current_user, appointment_id)


@router.patch(
    "/appointments/{appointment_id}/cancel",
    response_model=AppointmentResponse,
    summary="Cancel an appointment without deleting history",
)
def cancel_existing_appointment(
    appointment_id: int,
    cancel_request: AppointmentCancel,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return cancel_visible_appointment(db, current_user, appointment_id, cancel_request)


@router.patch(
    "/appointments/{appointment_id}/complete",
    response_model=AppointmentResponse,
    summary="Complete an appointment",
)
def complete_existing_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return complete_appointment(db, current_user, appointment_id)


@router.patch(
    "/appointments/{appointment_id}/notes",
    response_model=AppointmentResponse,
    summary="Add or update doctor notes",
)
def update_appointment_notes(
    appointment_id: int,
    notes: AppointmentNotes,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return add_appointment_notes(db, current_user, appointment_id, notes)


@router.delete(
    "/appointments/{appointment_id}",
    response_model=AppointmentResponse,
    summary="Soft-cancel an appointment",
)
def delete_appointment(
    appointment_id: int,
    cancel_request: AppointmentCancel = Body(
        default=AppointmentCancel(cancellation_reason="Cancelled via delete endpoint")
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return cancel_visible_appointment(db, current_user, appointment_id, cancel_request)


@router.get(
    "/doctor/appointments",
    response_model=List[AppointmentResponse],
    summary="List doctor appointments",
)
def read_doctor_appointments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_doctor_visible_appointments(db, current_user)


@router.get(
    "/patient/appointments",
    response_model=List[AppointmentResponse],
    summary="List patient appointments",
)
def read_patient_appointments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_patient_visible_appointments(db, current_user)


@router.get(
    "/doctor/available-slots",
    response_model=AvailableSlotsResponse,
    summary="Generate available slots from a doctor's weekly schedule",
)
def read_doctor_available_slots(
    doctor_id: int = Query(..., gt=0),
    appointment_date: date = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    slots = generate_available_slots(db, doctor_id, appointment_date)
    return AvailableSlotsResponse(
        doctor_id=doctor_id,
        appointment_date=appointment_date,
        slots=slots,
    )


@router.post(
    "/appointments/{appointment_id}/prepare",
    response_model=AppointmentPreparationResponse,
    summary="Generate intelligent preparation brief, questions, and checklist for an appointment",
)
def prepare_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.services.appointment_service import prepare_appointment_intelligence
    return prepare_appointment_intelligence(db, current_user, appointment_id)

