from datetime import date, timedelta

from app.auth.security import get_password_hash
from app.models.user import User, UserRole


def next_weekday(day_index):
    today = date.today()
    days_ahead = (day_index - today.weekday()) % 7
    if days_ahead == 0:
        days_ahead = 7
    return today + timedelta(days=days_ahead)


def create_user(db_session, email, role):
    user = User(
        full_name=f"{role.value.title()} User",
        email=email,
        hashed_password=get_password_hash("Velora@123"),
        role=role,
        is_active=True,
        is_verified=False,
    )
    db_session.add(user)
    db_session.commit()
    return user


def auth_headers(client, db_session, email, role):
    create_user(db_session, email, role)
    response = client.post(
        "/auth/login",
        json={
            "email": email,
            "password": "Velora@123",
        },
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def patient_profile_payload():
    return {
        "first_name": "Asha",
        "last_name": "Rao",
        "date_of_birth": "1992-04-12",
        "gender": "female",
        "blood_group": "O+",
        "phone": "+1 555 123 4567",
    }


def doctor_profile_payload(license_number="APT-12345", specialization="Cardiology"):
    return {
        "specialization": specialization,
        "qualification": "MD",
        "years_of_experience": 10,
        "medical_license_number": license_number,
        "hospital_name": "Velora Medical Center",
        "consultation_fee": 150,
        "phone": "+1 555 222 3333",
        "bio": "Helpful doctor",
        "consultation_duration_minutes": 30,
        "weekly_schedule": [
            {
                "day": "MONDAY",
                "start": "09:00",
                "end": "10:00",
            },
            {
                "day": "WEDNESDAY",
                "start": "10:00",
                "end": "11:00",
            },
        ],
    }


def create_patient(client, db_session, email="appointment.patient@example.com"):
    headers = auth_headers(client, db_session, email, UserRole.PATIENT)
    response = client.post(
        "/patients",
        headers=headers,
        json=patient_profile_payload(),
    )
    assert response.status_code == 201
    return headers, response.json()


def create_doctor(
    client,
    db_session,
    email="appointment.doctor@example.com",
    license_number="APT-12345",
):
    headers = auth_headers(client, db_session, email, UserRole.DOCTOR)
    response = client.post(
        "/doctors",
        headers=headers,
        json=doctor_profile_payload(license_number=license_number),
    )
    assert response.status_code == 201
    return headers, response.json()


def create_admin_headers(client, db_session):
    return auth_headers(
        client,
        db_session,
        "appointment.admin@example.com",
        UserRole.ADMIN,
    )


def appointment_payload(doctor_id, **overrides):
    payload = {
        "doctor_id": doctor_id,
        "appointment_date": next_weekday(0).isoformat(),
        "appointment_start": "09:00",
        "meeting_type": "ONLINE",
        "reason": "Routine consultation",
        "symptoms": "Chest discomfort",
    }
    payload.update(overrides)
    return payload


def book_appointment(client, patient_headers, doctor_id, **overrides):
    response = client.post(
        "/appointments",
        headers=patient_headers,
        json=appointment_payload(doctor_id, **overrides),
    )
    assert response.status_code == 201
    return response.json()


def test_successful_booking_and_available_slots(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    _, doctor = create_doctor(client, db_session)

    slots_response = client.get(
        f"/doctor/available-slots?doctor_id={doctor['id']}"
        f"&appointment_date={next_weekday(0).isoformat()}",
        headers=patient_headers,
    )
    appointment = book_appointment(client, patient_headers, doctor["id"])

    assert slots_response.status_code == 200
    assert len(slots_response.json()["slots"]) == 2
    assert appointment["status"] == "PENDING"
    assert appointment["appointment_number"]
    assert appointment["appointment_end"] == "09:30:00"


def test_wrong_role_cannot_book_appointment(client, db_session):
    doctor_headers, doctor = create_doctor(client, db_session)

    response = client.post(
        "/appointments",
        headers=doctor_headers,
        json=appointment_payload(doctor["id"]),
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Only patients can book appointments"


def test_invalid_slot_is_rejected(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    _, doctor = create_doctor(client, db_session)

    response = client.post(
        "/appointments",
        headers=patient_headers,
        json=appointment_payload(
            doctor["id"],
            appointment_start="08:00",
        ),
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Appointment is outside doctor's working hours"


def test_double_booking_is_rejected(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    second_patient_headers, _ = create_patient(
        client,
        db_session,
        email="second.patient@example.com",
    )
    _, doctor = create_doctor(client, db_session)
    book_appointment(client, patient_headers, doctor["id"])

    response = client.post(
        "/appointments",
        headers=second_patient_headers,
        json=appointment_payload(doctor["id"]),
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Doctor already has an appointment at this time"


def test_patient_double_booking_is_rejected(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    _, first_doctor = create_doctor(client, db_session)
    _, second_doctor = create_doctor(
        client,
        db_session,
        email="second.doctor@example.com",
        license_number="APT-67890",
    )
    book_appointment(client, patient_headers, first_doctor["id"])

    response = client.post(
        "/appointments",
        headers=patient_headers,
        json=appointment_payload(second_doctor["id"]),
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Patient already has an appointment at this time"


def test_cancelled_appointment_is_history_not_upcoming(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    _, doctor = create_doctor(client, db_session)
    appointment = book_appointment(client, patient_headers, doctor["id"])

    cancel_response = client.patch(
        f"/appointments/{appointment['id']}/cancel",
        headers=patient_headers,
        json={"cancellation_reason": "Patient is unavailable"},
    )
    upcoming_response = client.get("/appointments/upcoming", headers=patient_headers)
    history_response = client.get("/appointments/history", headers=patient_headers)

    assert cancel_response.status_code == 200
    cancelled = cancel_response.json()
    assert cancelled["status"] == "CANCELLED"
    assert cancelled["cancelled_by"] == "PATIENT"
    assert cancelled["cancelled_at"] is not None
    assert cancelled["cancellation_reason"] == "Patient is unavailable"
    assert upcoming_response.json() == []
    assert history_response.json()[0]["id"] == appointment["id"]


def test_doctor_can_confirm_complete_and_add_notes(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    doctor_headers, doctor = create_doctor(client, db_session)
    appointment = book_appointment(client, patient_headers, doctor["id"])

    confirm_response = client.patch(
        f"/appointments/{appointment['id']}/confirm",
        headers=doctor_headers,
    )
    notes_response = client.patch(
        f"/appointments/{appointment['id']}/notes",
        headers=doctor_headers,
        json={"doctor_notes": "Patient advised follow-up."},
    )
    complete_response = client.patch(
        f"/appointments/{appointment['id']}/complete",
        headers=doctor_headers,
    )

    assert confirm_response.status_code == 200
    assert confirm_response.json()["status"] == "CONFIRMED"
    assert notes_response.status_code == 200
    assert notes_response.json()["doctor_notes"] == "Patient advised follow-up."
    assert complete_response.status_code == 200
    assert complete_response.json()["status"] == "COMPLETED"


def test_patient_cannot_confirm_or_add_notes(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    _, doctor = create_doctor(client, db_session)
    appointment = book_appointment(client, patient_headers, doctor["id"])

    confirm_response = client.patch(
        f"/appointments/{appointment['id']}/confirm",
        headers=patient_headers,
    )
    notes_response = client.patch(
        f"/appointments/{appointment['id']}/notes",
        headers=patient_headers,
        json={"doctor_notes": "Nope"},
    )

    assert confirm_response.status_code == 403
    assert notes_response.status_code == 403


def test_delete_soft_cancels_without_removing_row(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    _, doctor = create_doctor(client, db_session)
    appointment = book_appointment(client, patient_headers, doctor["id"])

    delete_response = client.request(
        "DELETE",
        f"/appointments/{appointment['id']}",
        headers=patient_headers,
        json={"cancellation_reason": "Delete means cancel"},
    )
    read_response = client.get(
        f"/appointments/{appointment['id']}",
        headers=patient_headers,
    )

    assert delete_response.status_code == 200
    assert delete_response.json()["status"] == "CANCELLED"
    assert read_response.status_code == 200
    assert read_response.json()["status"] == "CANCELLED"


def test_admin_can_cancel_any_appointment(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    _, doctor = create_doctor(client, db_session)
    admin_headers = create_admin_headers(client, db_session)
    appointment = book_appointment(client, patient_headers, doctor["id"])

    response = client.patch(
        f"/appointments/{appointment['id']}/cancel",
        headers=admin_headers,
        json={"cancellation_reason": "Administrative cancellation"},
    )

    assert response.status_code == 200
    assert response.json()["cancelled_by"] == "ADMIN"


def test_appointment_routes_require_authentication(client):
    response = client.get("/appointments/me")

    assert response.status_code == 401


def test_appointment_visibility_is_limited_to_its_patient_and_doctor(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    other_patient_headers, _ = create_patient(
        client,
        db_session,
        email="other.appointment.patient@example.com",
    )
    doctor_headers, doctor = create_doctor(client, db_session)
    other_doctor_headers, _ = create_doctor(
        client,
        db_session,
        email="other.appointment.doctor@example.com",
        license_number="APT-99999",
    )
    appointment = book_appointment(client, patient_headers, doctor["id"])

    owner_response = client.get(f"/appointments/{appointment['id']}", headers=patient_headers)
    doctor_response = client.get(f"/appointments/{appointment['id']}", headers=doctor_headers)
    other_patient_response = client.get(
        f"/appointments/{appointment['id']}",
        headers=other_patient_headers,
    )
    other_doctor_response = client.get(
        f"/appointments/{appointment['id']}",
        headers=other_doctor_headers,
    )

    assert owner_response.status_code == 200
    assert doctor_response.status_code == 200
    assert other_patient_response.status_code == 403
    assert other_doctor_response.status_code == 403


def test_booked_appointment_is_visible_to_the_doctor(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    doctor_headers, doctor = create_doctor(client, db_session)
    appointment = book_appointment(client, patient_headers, doctor["id"])

    response = client.get("/doctor/appointments", headers=doctor_headers)

    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [appointment["id"]]


def test_appointment_events_create_private_readable_notifications(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    doctor_headers, doctor = create_doctor(client, db_session)
    book_appointment(client, patient_headers, doctor["id"])

    patient_notifications = client.get("/notifications", headers=patient_headers)
    doctor_notifications = client.get("/notifications", headers=doctor_headers)
    patient_notification = patient_notifications.json()["notifications"][0]

    assert patient_notifications.status_code == 200
    assert patient_notifications.json()["unread_count"] == 1
    assert patient_notification["title"] == "Appointment booked"
    assert doctor_notifications.status_code == 200
    assert doctor_notifications.json()["notifications"][0]["title"] == "New appointment booked"

    mark_read_response = client.patch(
        f"/notifications/{patient_notification['id']}/read",
        headers=patient_headers,
    )
    unread_response = client.get("/notifications", headers=patient_headers)
    foreign_notification_response = client.patch(
        f"/notifications/{patient_notification['id']}/read",
        headers=doctor_headers,
    )

    assert mark_read_response.status_code == 200
    assert mark_read_response.json()["is_read"] is True
    assert unread_response.json()["unread_count"] == 0
    assert foreign_notification_response.status_code == 404
