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


def doctor_profile_payload(license_number="MR-12345"):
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
                "end": "10:00",
            },
        ],
    }


def create_patient(client, db_session, email="record.patient@example.com"):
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
    email="record.doctor@example.com",
    license_number="MR-12345",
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
        "record.admin@example.com",
        UserRole.ADMIN,
    )


def appointment_payload(doctor_id):
    return {
        "doctor_id": doctor_id,
        "appointment_date": next_weekday(0).isoformat(),
        "appointment_start": "09:00",
        "meeting_type": "ONLINE",
        "reason": "Routine consultation",
        "symptoms": "Chest discomfort",
    }


def book_appointment(client, patient_headers, doctor_id):
    response = client.post(
        "/appointments",
        headers=patient_headers,
        json=appointment_payload(doctor_id),
    )
    assert response.status_code == 201
    return response.json()


def complete_appointment(client, patient_headers, doctor_headers, doctor_id):
    appointment = book_appointment(client, patient_headers, doctor_id)
    response = client.patch(
        f"/appointments/{appointment['id']}/complete",
        headers=doctor_headers,
    )
    assert response.status_code == 200
    assert response.json()["status"] == "COMPLETED"
    return response.json()


def medical_record_payload(appointment_id, **overrides):
    payload = {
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
    payload.update(overrides)
    return payload


def create_completed_record(client, db_session):
    patient_headers, patient = create_patient(client, db_session)
    doctor_headers, doctor = create_doctor(client, db_session)
    appointment = complete_appointment(
        client,
        patient_headers,
        doctor_headers,
        doctor["id"],
    )
    response = client.post(
        "/medical-records",
        headers=doctor_headers,
        json=medical_record_payload(appointment["id"]),
    )
    assert response.status_code == 201
    return patient_headers, doctor_headers, patient, doctor, appointment, response.json()


def test_create_medical_record_for_completed_appointment(client, db_session):
    _, _, patient, doctor, appointment, record = create_completed_record(
        client,
        db_session,
    )

    assert record["patient_id"] == patient["id"]
    assert record["doctor_id"] == doctor["id"]
    assert record["appointment_id"] == appointment["id"]
    assert record["diagnosis"] == "Stable angina"
    assert record["vital_signs"]["heart_rate"] == 72


def test_body_region_records_are_patient_scoped_and_filtered(client, db_session):
    patient_headers, _, _, _, _, _ = create_completed_record(client, db_session)

    heart_response = client.get("/medical-records/body-region/heart", headers=patient_headers)
    assert heart_response.status_code == 200
    assert len(heart_response.json()["records"]) == 1
    assert heart_response.json()["records"][0]["diagnosis"] == "Stable angina"
    assert heart_response.json()["appointments"][0]["reason"] == "Routine consultation"
    assert heart_response.json()["documents"] == []

    empty_response = client.get("/medical-records/body-region/eyes", headers=patient_headers)
    assert empty_response.status_code == 200
    assert empty_response.json() == {"records": [], "documents": [], "appointments": []}

    other_patient_headers, _ = create_patient(client, db_session, "other.region.patient@example.com")
    other_response = client.get("/medical-records/body-region/heart", headers=other_patient_headers)
    assert other_response.status_code == 200
    assert other_response.json() == {"records": [], "documents": [], "appointments": []}


def test_body_region_records_reject_non_patient_and_unknown_regions(client, db_session):
    doctor_headers, _ = create_doctor(client, db_session)
    forbidden = client.get("/medical-records/body-region/heart", headers=doctor_headers)
    assert forbidden.status_code == 403

    patient_headers, _ = create_patient(client, db_session)
    unknown = client.get("/medical-records/body-region/unicorn", headers=patient_headers)
    assert unknown.status_code == 404


def test_read_and_update_medical_record(client, db_session):
    _, doctor_headers, _, _, _, record = create_completed_record(client, db_session)

    read_response = client.get(
        f"/medical-records/{record['id']}",
        headers=doctor_headers,
    )
    update_response = client.put(
        f"/medical-records/{record['id']}",
        headers=doctor_headers,
        json={
            "diagnosis": "Improved stable angina",
            "treatment_plan": "Continue medication and walking plan",
        },
    )

    assert read_response.status_code == 200
    assert read_response.json()["id"] == record["id"]
    assert update_response.status_code == 200
    assert update_response.json()["diagnosis"] == "Improved stable angina"


def test_patient_can_view_only_their_own_records(client, db_session):
    patient_headers, _, patient, doctor, _, record = create_completed_record(
        client,
        db_session,
    )
    other_patient_headers, _ = create_patient(
        client,
        db_session,
        email="other.record.patient@example.com",
    )

    own_response = client.get(
        f"/medical-records/{record['id']}",
        headers=patient_headers,
    )
    other_response = client.get(
        f"/medical-records/{record['id']}",
        headers=other_patient_headers,
    )
    patient_records_response = client.get(
        f"/patients/{patient['id']}/medical-records",
        headers=patient_headers,
    )
    doctor_records_response = client.get(
        f"/doctors/{doctor['id']}/medical-records",
        headers=patient_headers,
    )

    assert own_response.status_code == 200
    assert other_response.status_code == 403
    assert len(patient_records_response.json()) == 1
    assert doctor_records_response.status_code == 200
    assert doctor_records_response.json()[0]["id"] == record["id"]


def test_doctor_can_view_only_assigned_records(client, db_session):
    _, _, _, _, _, record = create_completed_record(client, db_session)
    other_doctor_headers, _ = create_doctor(
        client,
        db_session,
        email="other.record.doctor@example.com",
        license_number="MR-67890",
    )

    read_response = client.get(
        f"/medical-records/{record['id']}",
        headers=other_doctor_headers,
    )
    update_response = client.put(
        f"/medical-records/{record['id']}",
        headers=other_doctor_headers,
        json={"diagnosis": "Unauthorized update"},
    )

    assert read_response.status_code == 403
    assert update_response.status_code == 403


def test_admin_has_full_medical_record_access(client, db_session):
    _, _, patient, doctor, _, record = create_completed_record(client, db_session)
    admin_headers = create_admin_headers(client, db_session)

    read_response = client.get(
        f"/medical-records/{record['id']}",
        headers=admin_headers,
    )
    list_response = client.get(
        "/medical-records/me"
        f"?patient_id={patient['id']}&doctor_id={doctor['id']}&diagnosis=angina",
        headers=admin_headers,
    )

    assert read_response.status_code == 200
    assert list_response.status_code == 200
    assert list_response.json()[0]["id"] == record["id"]


def test_duplicate_medical_record_is_rejected(client, db_session):
    _, doctor_headers, _, _, appointment, _ = create_completed_record(
        client,
        db_session,
    )

    response = client.post(
        "/medical-records",
        headers=doctor_headers,
        json=medical_record_payload(appointment["id"]),
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Medical record already exists for this appointment"


def test_invalid_appointment_status_is_rejected(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    doctor_headers, doctor = create_doctor(client, db_session)
    appointment = book_appointment(client, patient_headers, doctor["id"])

    response = client.post(
        "/medical-records",
        headers=doctor_headers,
        json=medical_record_payload(appointment["id"]),
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Medical records can only be created for completed appointments"
    )


def test_patient_cannot_create_or_update_medical_record(client, db_session):
    patient_headers, _, _, _, appointment, record = create_completed_record(
        client,
        db_session,
    )

    create_response = client.post(
        "/medical-records",
        headers=patient_headers,
        json=medical_record_payload(appointment["id"]),
    )
    update_response = client.put(
        f"/medical-records/{record['id']}",
        headers=patient_headers,
        json={"diagnosis": "Patient edit"},
    )

    assert create_response.status_code == 403
    assert update_response.status_code == 403


def test_medical_record_routes_require_authentication(client):
    response = client.get("/medical-records/me")

    assert response.status_code == 401
