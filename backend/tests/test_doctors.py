from app.auth.security import get_password_hash
from app.models.user import User, UserRole


def weekly_schedule():
    return [
        {
            "day": "MONDAY",
            "start": "09:00",
            "end": "17:00",
        },
        {
            "day": "WEDNESDAY",
            "start": "10:00",
            "end": "16:00",
        },
        {
            "day": "FRIDAY",
            "start": "09:00",
            "end": "13:00",
        },
    ]


def doctor_payload(**overrides):
    payload = {
        "specialization": "Cardiology",
        "qualification": "MD, DM Cardiology",
        "years_of_experience": 12,
        "medical_license_number": "MED-12345",
        "hospital_name": "Velora Medical Center",
        "consultation_fee": 150.0,
        "phone": "+1 555 222 3333",
        "bio": "Experienced cardiologist focused on preventive care.",
        "consultation_duration_minutes": 30,
        "weekly_schedule": weekly_schedule(),
    }
    payload.update(overrides)
    return payload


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


def doctor_headers(client, db_session, email="doctor.profile@example.com"):
    return auth_headers(client, db_session, email, UserRole.DOCTOR)


def patient_headers(client, db_session, email="patient.viewer@example.com"):
    return auth_headers(client, db_session, email, UserRole.PATIENT)


def create_doctor_profile(client, db_session, **overrides):
    headers = doctor_headers(client, db_session)
    response = client.post(
        "/doctors",
        headers=headers,
        json=doctor_payload(**overrides),
    )
    return headers, response


def test_create_doctor_profile(client, db_session):
    headers = doctor_headers(client, db_session)

    response = client.post(
        "/doctors",
        headers=headers,
        json=doctor_payload(),
    )

    assert response.status_code == 201
    data = response.json()
    assert data["specialization"] == "Cardiology"
    assert data["medical_license_number"] == "MED-12345"
    assert data["weekly_schedule"][0]["day"] == "MONDAY"


def test_read_doctor_profile(client, db_session):
    headers, create_response = create_doctor_profile(client, db_session)

    me_response = client.get("/doctors/me", headers=headers)
    public_response = client.get(
        f"/doctors/{create_response.json()['id']}",
        headers=patient_headers(client, db_session),
    )

    assert me_response.status_code == 200
    assert public_response.status_code == 200
    assert public_response.json()["qualification"] == "MD, DM Cardiology"


def test_update_doctor_profile(client, db_session):
    headers, _ = create_doctor_profile(client, db_session)

    response = client.put(
        "/doctors/me",
        headers=headers,
        json={
            "hospital_name": "Updated Hospital",
            "consultation_fee": 175.0,
            "weekly_schedule": [
                {
                    "day": "TUESDAY",
                    "start": "08:00",
                    "end": "12:00",
                }
            ],
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["hospital_name"] == "Updated Hospital"
    assert data["consultation_fee"] == 175.0
    assert data["weekly_schedule"][0]["day"] == "TUESDAY"


def test_delete_doctor_profile(client, db_session):
    headers, _ = create_doctor_profile(client, db_session)

    delete_response = client.delete("/doctors/me", headers=headers)
    read_response = client.get("/doctors/me", headers=headers)

    assert delete_response.status_code == 204
    assert read_response.status_code == 404


def test_list_and_search_doctors(client, db_session):
    create_doctor_profile(client, db_session)
    headers = patient_headers(client, db_session)

    list_response = client.get("/doctors", headers=headers)
    search_response = client.get(
        "/doctors/search?specialization=cardio",
        headers=headers,
    )

    assert list_response.status_code == 200
    assert len(list_response.json()) == 1
    assert search_response.status_code == 200
    assert search_response.json()[0]["specialization"] == "Cardiology"


def test_doctor_routes_reject_wrong_role(client, db_session):
    headers = patient_headers(client, db_session)

    response = client.post(
        "/doctors",
        headers=headers,
        json=doctor_payload(),
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Doctor role required"


def test_doctor_routes_require_authentication(client):
    response = client.get("/doctors")

    assert response.status_code == 401


def test_patient_can_view_but_not_modify_doctors(client, db_session):
    _, create_response = create_doctor_profile(client, db_session)
    headers = patient_headers(client, db_session)

    read_response = client.get(
        f"/doctors/{create_response.json()['id']}",
        headers=headers,
    )
    update_response = client.put(
        "/doctors/me",
        headers=headers,
        json={"hospital_name": "Nope"},
    )

    assert read_response.status_code == 200
    assert update_response.status_code == 403


def test_doctor_validation_rejects_invalid_values(client, db_session):
    headers = doctor_headers(client, db_session)

    response = client.post(
        "/doctors",
        headers=headers,
        json=doctor_payload(
            phone="123",
            consultation_fee=-1,
            years_of_experience=-2,
            medical_license_number="BAD LICENSE",
        ),
    )

    assert response.status_code == 422


def test_doctor_validation_rejects_invalid_schedule(client, db_session):
    headers = doctor_headers(client, db_session)

    response = client.post(
        "/doctors",
        headers=headers,
        json=doctor_payload(
            weekly_schedule=[
                {
                    "day": "MONDAY",
                    "start": "17:00",
                    "end": "09:00",
                },
                {
                    "day": "MONDAY",
                    "start": "10:00",
                    "end": "12:00",
                },
            ]
        ),
    )

    assert response.status_code == 422


def test_doctor_license_number_must_be_unique(client, db_session):
    create_doctor_profile(client, db_session)
    headers = doctor_headers(client, db_session, email="second.doctor@example.com")

    response = client.post(
        "/doctors",
        headers=headers,
        json=doctor_payload(),
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Medical license number already exists"
