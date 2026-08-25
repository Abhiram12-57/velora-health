from datetime import date, timedelta
from io import BytesIO

import pytest

from app.auth.security import get_password_hash
from app.models.user import User, UserRole
from app.services.document_storage import document_storage


@pytest.fixture(autouse=True)
def use_temp_uploads(tmp_path):
    original_upload_root = document_storage.upload_root
    document_storage.upload_root = tmp_path / "uploads"
    yield
    document_storage.upload_root = original_upload_root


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


def patient_payload():
    return {
        "first_name": "Asha",
        "last_name": "Rao",
        "date_of_birth": "1992-04-12",
        "gender": "female",
        "blood_group": "O+",
        "phone": "+1 555 123 4567",
    }


def doctor_payload(license_number="DOC-12345"):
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


def create_patient(client, db_session, email="document.patient@example.com"):
    headers = auth_headers(client, db_session, email, UserRole.PATIENT)
    response = client.post("/patients", headers=headers, json=patient_payload())
    assert response.status_code == 201
    return headers, response.json()


def create_doctor(
    client,
    db_session,
    email="document.doctor@example.com",
    license_number="DOC-12345",
):
    headers = auth_headers(client, db_session, email, UserRole.DOCTOR)
    response = client.post(
        "/doctors",
        headers=headers,
        json=doctor_payload(license_number=license_number),
    )
    assert response.status_code == 201
    return headers, response.json()


def create_admin_headers(client, db_session):
    return auth_headers(client, db_session, "document.admin@example.com", UserRole.ADMIN)


def appointment_payload(doctor_id):
    return {
        "doctor_id": doctor_id,
        "appointment_date": next_weekday(0).isoformat(),
        "appointment_start": "09:00",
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
        "follow_up_date": (date.today() + timedelta(days=30)).isoformat(),
    }


def create_completed_record(client, db_session):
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
    return patient_headers, doctor_headers, patient, doctor, record_response.json()


def upload_document(
    client,
    headers,
    patient_id,
    file_content=b"%PDF-1.4 document",
    filename="report.pdf",
    content_type="application/pdf",
    **data_overrides,
):
    data = {
        "patient_id": str(patient_id),
        "document_category": "Blood Report",
        "description": "Quarterly lab report",
    }
    data.update({key: str(value) for key, value in data_overrides.items()})
    return client.post(
        "/documents/upload",
        headers=headers,
        data=data,
        files={
            "file": (
                filename,
                BytesIO(file_content),
                content_type,
            ),
        },
    )


def test_doctor_can_upload_document_for_assigned_patient(client, db_session):
    _, doctor_headers, patient, doctor, record = create_completed_record(
        client,
        db_session,
    )

    response = upload_document(
        client,
        doctor_headers,
        patient["id"],
        medical_record_id=record["id"],
    )

    assert response.status_code == 201
    document = response.json()
    assert document["patient_id"] == patient["id"]
    assert document["doctor_id"] == doctor["id"]
    assert document["medical_record_id"] == record["id"]
    assert document["document_category"] == "Blood Report"
    assert document["original_filename"] == "report.pdf"
    assert document["file_type"] == "pdf"
    assert document["file_size"] == len(b"%PDF-1.4 document")
    assert document["is_ai_processed"] is False
    assert document["ai_summary"] is None


def test_patient_can_upload_and_delete_own_document(client, db_session):
    patient_headers, patient = create_patient(
        client,
        db_session,
        email="document.patient.upload@example.com",
    )

    response = client.post(
        "/documents/upload",
        headers=patient_headers,
        data={
            "patient_id": str(patient["id"]),
            "document_category": "Blood Report",
            "description": "Self-uploaded report",
        },
        files={
            "file": (
                "report.pdf",
                BytesIO(b"%PDF-1.4 self-upload"),
                "application/pdf",
            ),
        },
    )

    assert response.status_code == 201
    document = response.json()
    assert document["patient_id"] == patient["id"]
    assert document["doctor_id"] is None
    assert document["description"] == "Self-uploaded report"

    delete_response = client.delete(
        f"/documents/{document['id']}",
        headers=patient_headers,
    )

    assert delete_response.status_code == 204


def test_document_metadata_can_be_read_and_listed(client, db_session):
    patient_headers, doctor_headers, patient, _, record = create_completed_record(
        client,
        db_session,
    )
    document = upload_document(
        client,
        doctor_headers,
        patient["id"],
        medical_record_id=record["id"],
    ).json()

    read_response = client.get(
        f"/documents/{document['id']}",
        headers=patient_headers,
    )
    my_documents_response = client.get("/documents/me", headers=patient_headers)
    patient_documents_response = client.get(
        f"/patients/{patient['id']}/documents",
        headers=patient_headers,
    )
    record_documents_response = client.get(
        f"/medical-records/{record['id']}/documents",
        headers=doctor_headers,
    )

    assert read_response.status_code == 200
    assert read_response.json()["id"] == document["id"]
    assert my_documents_response.status_code == 200
    assert my_documents_response.json()[0]["id"] == document["id"]
    assert patient_documents_response.status_code == 200
    assert patient_documents_response.json()[0]["id"] == document["id"]
    assert record_documents_response.status_code == 200
    assert record_documents_response.json()[0]["id"] == document["id"]


def test_admin_can_delete_document(client, db_session):
    _, doctor_headers, patient, _, record = create_completed_record(client, db_session)
    admin_headers = create_admin_headers(client, db_session)
    document = upload_document(
        client,
        doctor_headers,
        patient["id"],
        medical_record_id=record["id"],
    ).json()

    delete_response = client.delete(
        f"/documents/{document['id']}",
        headers=admin_headers,
    )
    read_response = client.get(
        f"/documents/{document['id']}",
        headers=admin_headers,
    )

    assert delete_response.status_code == 204
    assert read_response.status_code == 404


def test_unauthorized_document_access_is_rejected(client, db_session):
    _, doctor_headers, patient, _, record = create_completed_record(client, db_session)
    other_patient_headers, _ = create_patient(
        client,
        db_session,
        email="other.document.patient@example.com",
    )
    other_doctor_headers, _ = create_doctor(
        client,
        db_session,
        email="other.document.doctor@example.com",
        license_number="DOC-67890",
    )
    document = upload_document(
        client,
        doctor_headers,
        patient["id"],
        medical_record_id=record["id"],
    ).json()

    patient_read_response = client.get(
        f"/documents/{document['id']}",
        headers=other_patient_headers,
    )
    doctor_read_response = client.get(
        f"/documents/{document['id']}",
        headers=other_doctor_headers,
    )
    upload_response = upload_document(
        client,
        other_doctor_headers,
        patient["id"],
        doctor_id=document["doctor_id"],
    )

    assert patient_read_response.status_code == 403
    assert doctor_read_response.status_code == 403
    assert upload_response.status_code == 403


def test_unsupported_file_type_is_rejected(client, db_session):
    _, doctor_headers, patient, _, record = create_completed_record(client, db_session)

    response = upload_document(
        client,
        doctor_headers,
        patient["id"],
        file_content=b"plain text",
        filename="notes.txt",
        content_type="text/plain",
        medical_record_id=record["id"],
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Unsupported file type. Allowed types: PDF, PNG, JPG, JPEG"
    )


def test_file_size_limit_is_enforced(client, db_session, monkeypatch):
    from app.services import document_storage as storage_module

    _, doctor_headers, patient, _, record = create_completed_record(client, db_session)
    monkeypatch.setattr(storage_module, "MAX_FILE_SIZE_BYTES", 8)

    response = upload_document(
        client,
        doctor_headers,
        patient["id"],
        file_content=b"%PDF-1.4 too large",
        medical_record_id=record["id"],
    )

    assert response.status_code == 413
    assert response.json()["detail"] == "File size exceeds 25 MB limit"


def test_document_routes_require_authentication(client):
    response = client.get("/documents/me")

    assert response.status_code == 401
