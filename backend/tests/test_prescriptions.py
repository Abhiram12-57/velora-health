from datetime import date, timedelta

from app.auth.security import get_password_hash
from app.models.appointment import Appointment, AppointmentStatus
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


def create_admin_headers(client, db_session):
    return auth_headers(
        client,
        db_session,
        "prescription.admin@example.com",
        UserRole.ADMIN,
    )


def patient_payload():
    return {
        "first_name": "Asha",
        "last_name": "Rao",
        "date_of_birth": "1992-04-12",
        "gender": "female",
        "blood_group": "O+",
        "phone": "+1 555 123 4567",
    }


def doctor_payload(license_number="RX-12345"):
    return {
        "specialization": "Cardiology",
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
                "end": "11:00",
            },
        ],
    }


def create_patient(client, db_session, email="prescription.patient@example.com"):
    headers = auth_headers(client, db_session, email, UserRole.PATIENT)
    response = client.post("/patients", headers=headers, json=patient_payload())
    assert response.status_code == 201
    return headers, response.json()


def create_doctor(
    client,
    db_session,
    email="prescription.doctor@example.com",
    license_number="RX-12345",
):
    headers = auth_headers(client, db_session, email, UserRole.DOCTOR)
    response = client.post(
        "/doctors",
        headers=headers,
        json=doctor_payload(license_number=license_number),
    )
    assert response.status_code == 201
    return headers, response.json()


def appointment_payload(doctor_id, start="09:00"):
    return {
        "doctor_id": doctor_id,
        "appointment_date": next_weekday(0).isoformat(),
        "appointment_start": start,
        "meeting_type": "ONLINE",
        "reason": "Routine consultation",
        "symptoms": "Chest discomfort",
    }


def medical_record_payload(appointment_id):
    return {
        "appointment_id": appointment_id,
        "chief_complaint": "Chest pain",
        "symptoms": "Mild discomfort after exercise",
        "diagnosis": "Stable angina",
        "treatment_plan": "Lifestyle changes and follow-up",
        "medications": "Aspirin",
        "doctor_notes": "Patient is stable.",
        "vital_signs": {
            "blood_pressure": "120/80",
            "heart_rate": 72,
        },
        "allergies": "Penicillin",
        "follow_up_date": (date.today() + timedelta(days=30)).isoformat(),
    }


def prescription_payload(medical_record_id, **overrides):
    payload = {
        "medical_record_id": medical_record_id,
        "prescription_date": date.today().isoformat(),
        "notes": "Take after meals.",
        "items": [
            {
                "medicine_name": "Aspirin",
                "dosage": "75mg",
                "frequency": "Once daily",
                "duration_days": 30,
                "route": "oral",
                "instructions": "Take after breakfast.",
                "quantity": 30,
            },
            {
                "medicine_name": "Atorvastatin",
                "dosage": "10mg",
                "frequency": "Once nightly",
                "duration_days": 30,
                "route": "oral",
                "instructions": "Take before sleep.",
                "quantity": 30,
            },
        ],
    }
    payload.update(overrides)
    return payload


def create_completed_medical_record(client, db_session):
    patient_headers, patient = create_patient(client, db_session)
    doctor_headers, doctor = create_doctor(client, db_session)
    appointment_response = client.post(
        "/appointments",
        headers=patient_headers,
        json=appointment_payload(doctor["id"]),
    )
    assert appointment_response.status_code == 201
    appointment = appointment_response.json()

    complete_response = client.patch(
        f"/appointments/{appointment['id']}/complete",
        headers=doctor_headers,
    )
    assert complete_response.status_code == 200

    record_response = client.post(
        "/medical-records",
        headers=doctor_headers,
        json=medical_record_payload(appointment["id"]),
    )
    assert record_response.status_code == 201
    return patient_headers, doctor_headers, patient, doctor, appointment, record_response.json()


def create_prescription_record(client, db_session):
    patient_headers, doctor_headers, patient, doctor, appointment, record = (
        create_completed_medical_record(client, db_session)
    )
    response = client.post(
        "/prescriptions",
        headers=doctor_headers,
        json=prescription_payload(record["id"]),
    )
    assert response.status_code == 201
    return patient_headers, doctor_headers, patient, doctor, appointment, record, response.json()


def test_create_prescription_with_multiple_medicines(client, db_session):
    _, _, patient, doctor, _, record, prescription = create_prescription_record(
        client,
        db_session,
    )

    assert prescription["patient_id"] == patient["id"]
    assert prescription["doctor_id"] == doctor["id"]
    assert prescription["medical_record_id"] == record["id"]
    assert len(prescription["items"]) == 2
    assert prescription["items"][0]["medicine_name"] == "Aspirin"


def test_read_and_update_prescription(client, db_session):
    _, doctor_headers, _, _, _, _, prescription = create_prescription_record(
        client,
        db_session,
    )

    read_response = client.get(
        f"/prescriptions/{prescription['id']}",
        headers=doctor_headers,
    )
    update_response = client.put(
        f"/prescriptions/{prescription['id']}",
        headers=doctor_headers,
        json={
            "notes": "Updated instructions.",
            "items": [
                {
                    "medicine_name": "Metoprolol",
                    "dosage": "25mg",
                    "frequency": "Twice daily",
                    "duration_days": 14,
                    "route": "oral",
                    "instructions": "Monitor pulse.",
                    "quantity": 28,
                }
            ],
        },
    )

    assert read_response.status_code == 200
    assert update_response.status_code == 200
    assert update_response.json()["notes"] == "Updated instructions."
    assert len(update_response.json()["items"]) == 1
    assert update_response.json()["items"][0]["medicine_name"] == "Metoprolol"


def test_patient_can_read_only_own_prescriptions(client, db_session):
    patient_headers, _, patient, doctor, _, _, prescription = create_prescription_record(
        client,
        db_session,
    )
    other_patient_headers, _ = create_patient(
        client,
        db_session,
        email="other.prescription.patient@example.com",
    )

    own_response = client.get(
        f"/prescriptions/{prescription['id']}",
        headers=patient_headers,
    )
    other_response = client.get(
        f"/prescriptions/{prescription['id']}",
        headers=other_patient_headers,
    )
    patient_list_response = client.get(
        f"/patients/{patient['id']}/prescriptions",
        headers=patient_headers,
    )
    doctor_list_response = client.get(
        f"/doctors/{doctor['id']}/prescriptions",
        headers=patient_headers,
    )
    update_response = client.put(
        f"/prescriptions/{prescription['id']}",
        headers=patient_headers,
        json={"notes": "Patient should not update"},
    )

    assert own_response.status_code == 200
    assert other_response.status_code == 403
    assert patient_list_response.status_code == 200
    assert len(patient_list_response.json()) == 1
    assert doctor_list_response.status_code == 200
    assert update_response.status_code == 403


def test_doctor_can_manage_only_own_prescriptions(client, db_session):
    _, _, _, _, _, _, prescription = create_prescription_record(client, db_session)
    other_doctor_headers, _ = create_doctor(
        client,
        db_session,
        email="other.prescription.doctor@example.com",
        license_number="RX-67890",
    )

    read_response = client.get(
        f"/prescriptions/{prescription['id']}",
        headers=other_doctor_headers,
    )
    update_response = client.put(
        f"/prescriptions/{prescription['id']}",
        headers=other_doctor_headers,
        json={"notes": "Unauthorized"},
    )

    assert read_response.status_code == 403
    assert update_response.status_code == 403


def test_admin_can_read_update_and_delete_prescription(client, db_session):
    _, _, patient, doctor, _, _, prescription = create_prescription_record(
        client,
        db_session,
    )
    admin_headers = create_admin_headers(client, db_session)

    list_response = client.get(
        "/prescriptions/me"
        f"?patient_id={patient['id']}&doctor_id={doctor['id']}&medicine=aspirin",
        headers=admin_headers,
    )
    update_response = client.put(
        f"/prescriptions/{prescription['id']}",
        headers=admin_headers,
        json={"notes": "Admin update"},
    )
    delete_response = client.delete(
        f"/prescriptions/{prescription['id']}",
        headers=admin_headers,
    )
    read_response = client.get(
        f"/prescriptions/{prescription['id']}",
        headers=admin_headers,
    )

    assert list_response.status_code == 200
    assert list_response.json()[0]["id"] == prescription["id"]
    assert update_response.status_code == 200
    assert update_response.json()["notes"] == "Admin update"
    assert delete_response.status_code == 204
    assert read_response.status_code == 404


def test_duplicate_prescription_is_rejected(client, db_session):
    _, doctor_headers, _, _, _, record, _ = create_prescription_record(
        client,
        db_session,
    )

    response = client.post(
        "/prescriptions",
        headers=doctor_headers,
        json=prescription_payload(record["id"]),
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Prescription already exists for this medical record"


def test_invalid_medical_record_is_rejected(client, db_session):
    _, doctor_headers, _, _, _, _, _ = create_prescription_record(client, db_session)

    response = client.post(
        "/prescriptions",
        headers=doctor_headers,
        json=prescription_payload(9999),
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Medical record not found"


def test_invalid_appointment_status_is_rejected(client, db_session):
    _, doctor_headers, _, _, appointment, record, _ = create_prescription_record(
        client,
        db_session,
    )
    existing = db_session.query(Appointment).filter(Appointment.id == appointment["id"]).first()
    existing.status = AppointmentStatus.PENDING
    db_session.add(existing)
    db_session.commit()

    response = client.post(
        "/prescriptions",
        headers=doctor_headers,
        json=prescription_payload(record["id"]),
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Prescription can only be created for completed appointments"
    )


def test_prescription_validation_rejects_bad_items(client, db_session):
    _, doctor_headers, _, _, _, record = create_completed_medical_record(
        client,
        db_session,
    )

    empty_response = client.post(
        "/prescriptions",
        headers=doctor_headers,
        json=prescription_payload(record["id"], items=[]),
    )
    invalid_response = client.post(
        "/prescriptions",
        headers=doctor_headers,
        json=prescription_payload(
            record["id"],
            items=[
                {
                    "medicine_name": "Aspirin",
                    "dosage": "one tablet",
                    "frequency": "Once daily",
                    "duration_days": 0,
                    "quantity": -1,
                }
            ],
        ),
    )

    assert empty_response.status_code == 422
    assert invalid_response.status_code == 422


def test_prescription_search_by_medicine_and_date_range(client, db_session):
    patient_headers, doctor_headers, patient, doctor, _, _, prescription = (
        create_prescription_record(client, db_session)
    )

    patient_search = client.get(
        "/prescriptions/me?medicine=atorvastatin"
        f"&date_from={date.today().isoformat()}&date_to={date.today().isoformat()}",
        headers=patient_headers,
    )
    patient_route_search = client.get(
        f"/patients/{patient['id']}/prescriptions?medicine=aspirin",
        headers=patient_headers,
    )
    doctor_route_search = client.get(
        f"/doctors/{doctor['id']}/prescriptions?patient_id={patient['id']}"
        "&medicine=aspirin",
        headers=doctor_headers,
    )

    assert patient_search.status_code == 200
    assert patient_search.json()[0]["id"] == prescription["id"]
    assert patient_route_search.status_code == 200
    assert doctor_route_search.status_code == 200
    assert doctor_route_search.json()[0]["id"] == prescription["id"]


def test_only_doctors_can_create_prescriptions(client, db_session):
    patient_headers, _, _, _, _, record = create_completed_medical_record(
        client,
        db_session,
    )
    admin_headers = create_admin_headers(client, db_session)

    patient_response = client.post(
        "/prescriptions",
        headers=patient_headers,
        json=prescription_payload(record["id"]),
    )
    admin_response = client.post(
        "/prescriptions",
        headers=admin_headers,
        json=prescription_payload(record["id"]),
    )

    assert patient_response.status_code == 403
    assert admin_response.status_code == 403


def test_prescription_routes_require_authentication(client):
    response = client.get("/prescriptions/me")

    assert response.status_code == 401
