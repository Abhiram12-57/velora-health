from app.auth.security import get_password_hash
from app.models.user import User, UserRole


def patient_payload(**overrides):
    payload = {
        "first_name": "Asha",
        "last_name": "Rao",
        "date_of_birth": "1992-04-12",
        "gender": "female",
        "blood_group": "O+",
        "phone": "+1 555 123 4567",
        "emergency_contact_name": "Mira Rao",
        "emergency_contact_phone": "+1 555 987 6543",
        "address": "100 Wellness Street",
        "city": "Austin",
        "state": "Texas",
        "country": "USA",
        "postal_code": "73301",
        "allergies": "Penicillin",
        "chronic_conditions": "None",
        "height_cm": 168,
        "weight_kg": 62,
    }
    payload.update(overrides)
    return payload


def register_user(client, email="patient.profile@example.com", password="Velora@123"):
    return client.post(
        "/auth/register",
        json={
            "full_name": "Patient Profile",
            "email": email,
            "password": password,
        },
    )


def auth_headers(client, email="patient.profile@example.com", password="Velora@123"):
    register_user(client, email, password)
    response = client.post(
        "/auth/login",
        json={
            "email": email,
            "password": password,
        },
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def create_doctor_headers(client, db_session):
    doctor = User(
        full_name="Doctor User",
        email="doctor@example.com",
        hashed_password=get_password_hash("Velora@123"),
        role=UserRole.DOCTOR,
        is_active=True,
        is_verified=False,
    )
    db_session.add(doctor)
    db_session.commit()

    response = client.post(
        "/auth/login",
        json={
            "email": "doctor@example.com",
            "password": "Velora@123",
        },
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_create_patient_profile(client):
    headers = auth_headers(client)

    response = client.post(
        "/patients",
        headers=headers,
        json=patient_payload(),
    )

    assert response.status_code == 201
    data = response.json()
    assert data["first_name"] == "Asha"
    assert data["blood_group"] == "O+"
    assert data["phone"] == "+1 555 123 4567"


def test_patient_registration_defers_profile_until_onboarding(client):
    registration = register_user(client, email="onboarding.patient@example.com")

    assert registration.status_code == 201
    assert registration.json()["role"] == "PATIENT"
    assert registration.json()["patient_profile"] is None

    login = client.post(
        "/auth/login",
        json={"email": "onboarding.patient@example.com", "password": "Velora@123"},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    # Demographic and contact details are collected through profile onboarding.
    assert client.get("/patients/me", headers=headers).status_code == 404

    created = client.post("/patients", headers=headers, json=patient_payload())
    assert created.status_code == 201

    profile = client.get("/patients/me", headers=headers)
    assert profile.status_code == 200
    assert profile.json()["user_id"] == registration.json()["id"]


def test_patient_profile_cannot_be_created_twice(client):
    headers = auth_headers(client, email="duplicate.profile@example.com")

    first = client.post("/patients", headers=headers, json=patient_payload())
    duplicate = client.post("/patients", headers=headers, json=patient_payload())

    assert first.status_code == 201
    assert duplicate.status_code == 400
    assert duplicate.json()["detail"] == "Patient profile already exists"


def test_read_patient_profile(client):
    headers = auth_headers(client)
    client.post("/patients", headers=headers, json=patient_payload())

    response = client.get("/patients/me", headers=headers)

    assert response.status_code == 200
    assert response.json()["last_name"] == "Rao"


def test_update_patient_profile(client):
    headers = auth_headers(client)
    client.post("/patients", headers=headers, json=patient_payload())

    response = client.put(
        "/patients/me",
        headers=headers,
        json={
            "city": "Seattle",
            "height_cm": 170,
            "weight_kg": 64,
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["city"] == "Seattle"
    assert data["height_cm"] == 170
    assert data["weight_kg"] == 64


def test_delete_patient_profile(client):
    headers = auth_headers(client)
    client.post("/patients", headers=headers, json=patient_payload())

    delete_response = client.delete("/patients/me", headers=headers)
    read_response = client.get("/patients/me", headers=headers)

    assert delete_response.status_code == 204
    assert read_response.status_code == 404


def test_patient_routes_require_authentication(client):
    response = client.get("/patients/me")

    assert response.status_code == 401


def test_patient_routes_reject_wrong_role(client, db_session):
    headers = create_doctor_headers(client, db_session)

    response = client.post(
        "/patients",
        headers=headers,
        json=patient_payload(),
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Patient role required"
    assert client.get("/patients/me", headers=headers).status_code == 403


def test_patient_validation_rejects_invalid_blood_group(client):
    headers = auth_headers(client)

    response = client.post(
        "/patients",
        headers=headers,
        json=patient_payload(blood_group="X+"),
    )

    assert response.status_code == 422


def test_patient_validation_rejects_invalid_phone(client):
    headers = auth_headers(client)

    response = client.post(
        "/patients",
        headers=headers,
        json=patient_payload(phone="123"),
    )

    assert response.status_code == 422


def test_patient_validation_rejects_invalid_height_weight_and_dob(client):
    headers = auth_headers(client)

    response = client.post(
        "/patients",
        headers=headers,
        json=patient_payload(
            date_of_birth="2999-01-01",
            height_cm=500,
            weight_kg=0,
        ),
    )

    assert response.status_code == 422
