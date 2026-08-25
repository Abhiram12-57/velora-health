from datetime import date, timedelta
from io import BytesIO

import pytest

from app.auth.security import get_password_hash
from app.models.ai_interaction import AIInteraction
from app.models.user import User, UserRole
from app.services.document_storage import document_storage


class FakeAIProvider:
    name = "fake"
    model = "fake-health-model"

    def generate(self, prompt: str) -> str:
        return f"Mock AI response for: {prompt[:80]}"


@pytest.fixture(autouse=True)
def use_fake_ai_and_temp_uploads(monkeypatch, tmp_path):
    from app.services import ai_assistant_service

    original_upload_root = document_storage.upload_root
    document_storage.upload_root = tmp_path / "uploads"
    monkeypatch.setattr(
        ai_assistant_service,
        "get_ai_provider",
        lambda: FakeAIProvider(),
    )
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
        json={"email": email, "password": "Velora@123"},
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
        "allergies": "Penicillin",
        "chronic_conditions": "Hypertension",
    }


def doctor_payload(license_number="AI-12345"):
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


def create_patient(client, db_session, email="ai.patient@example.com"):
    headers = auth_headers(client, db_session, email, UserRole.PATIENT)
    response = client.post("/patients", headers=headers, json=patient_payload())
    assert response.status_code == 201
    return headers, response.json()


def create_doctor(
    client,
    db_session,
    email="ai.doctor@example.com",
    license_number="AI-12345",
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
    return auth_headers(client, db_session, "ai.admin@example.com", UserRole.ADMIN)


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


def prescription_payload(medical_record_id):
    return {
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
            }
        ],
    }


def upload_document(client, headers, patient_id, medical_record_id):
    return client.post(
        "/documents/upload",
        headers=headers,
        data={
            "patient_id": str(patient_id),
            "medical_record_id": str(medical_record_id),
            "document_category": "Blood Report",
            "description": "Hemoglobin 13.2 and glucose 92",
        },
        files={
            "file": (
                "blood-report.pdf",
                BytesIO(b"%PDF-1.4 Hemoglobin 13.2 Glucose 92"),
                "application/pdf",
            )
        },
    )


def create_ai_context(client, db_session):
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
    record = record_response.json()

    prescription_response = client.post(
        "/prescriptions",
        headers=doctor_headers,
        json=prescription_payload(record["id"]),
    )
    assert prescription_response.status_code == 201
    prescription = prescription_response.json()

    document_response = upload_document(
        client,
        doctor_headers,
        patient["id"],
        record["id"],
    )
    assert document_response.status_code == 201
    document = document_response.json()

    return patient_headers, doctor_headers, patient, doctor, record, prescription, document


def assert_ai_response(payload):
    assert payload["provider"] == "fake"
    assert payload["model"] == "fake-health-model"
    assert "consult a qualified healthcare professional" in payload["disclaimer"]


def test_prescription_summary_uses_mocked_ai_provider(client, db_session):
    _, doctor_headers, _, _, _, prescription, _ = create_ai_context(client, db_session)

    response = client.post(
        "/ai/prescription-summary",
        headers=doctor_headers,
        json={"prescription_id": prescription["id"]},
    )

    assert response.status_code == 200
    assert "Mock AI response" in response.json()["summary"]
    assert_ai_response(response.json())
    assert db_session.query(AIInteraction).count() == 1


def test_medical_record_document_and_health_summaries(client, db_session):
    patient_headers, _, patient, _, record, _, document = create_ai_context(
        client,
        db_session,
    )

    record_response = client.post(
        "/ai/medical-record-summary",
        headers=patient_headers,
        json={"medical_record_id": record["id"]},
    )
    document_response = client.post(
        "/ai/document-summary",
        headers=patient_headers,
        json={"document_id": document["id"]},
    )
    health_response = client.get("/ai/health-summary", headers=patient_headers)

    assert record_response.status_code == 200
    assert_ai_response(record_response.json())
    assert document_response.status_code == 200
    assert document_response.json()["context"]["file_type"] == "pdf"
    assert_ai_response(document_response.json())
    assert health_response.status_code == 200
    assert health_response.json()["context"]["patient_id"] == patient["id"]
    assert_ai_response(health_response.json())
    assert db_session.query(AIInteraction).count() == 3


def test_ai_chat_is_context_aware_and_safe(client, db_session):
    patient_headers, _, patient, _, _, _, _ = create_ai_context(client, db_session)

    response = client.post(
        "/ai/chat",
        headers=patient_headers,
        json={"message": "Can you explain my recent care plan?"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert "Mock AI response" in payload["message"]
    assert payload["context"]["patient_id"] == patient["id"]
    assert_ai_response(payload)


def test_doctor_can_use_ai_for_assigned_patient(client, db_session):
    _, doctor_headers, patient, _, _, _, _ = create_ai_context(client, db_session)

    response = client.post(
        "/ai/chat",
        headers=doctor_headers,
        json={
            "patient_id": patient["id"],
            "message": "Summarize the patient's current history.",
        },
    )

    assert response.status_code == 200
    assert response.json()["context"]["patient_id"] == patient["id"]


def test_ai_rejects_unauthorized_patient_context(client, db_session):
    _, _, patient, _, _, prescription, _ = create_ai_context(client, db_session)
    other_patient_headers, _ = create_patient(
        client,
        db_session,
        email="other.ai.patient@example.com",
    )
    other_doctor_headers, _ = create_doctor(
        client,
        db_session,
        email="other.ai.doctor@example.com",
        license_number="AI-67890",
    )

    patient_chat_response = client.post(
        "/ai/chat",
        headers=other_patient_headers,
        json={"patient_id": patient["id"], "message": "Show me context"},
    )
    doctor_chat_response = client.post(
        "/ai/chat",
        headers=other_doctor_headers,
        json={"patient_id": patient["id"], "message": "Show me context"},
    )
    prescription_response = client.post(
        "/ai/prescription-summary",
        headers=other_patient_headers,
        json={"prescription_id": prescription["id"]},
    )

    assert patient_chat_response.status_code == 403
    assert doctor_chat_response.status_code == 403
    assert prescription_response.status_code == 403


def test_ai_routes_require_authentication(client):
    response = client.post("/ai/chat", json={"message": "Hello"})

    assert response.status_code == 401
