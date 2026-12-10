from tests.test_appointments import book_appointment, create_doctor, create_patient, create_user

from app.auth.security import get_password_hash
from app.models.user import User, UserRole


def headers_for(client, db_session, email, role):
    create_user(db_session, email, role)
    response = client.post("/auth/login", json={"email": email, "password": "Velora@123"})
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_admin_routes_reject_unauthenticated_patient_and_doctor(client, db_session):
    patient_headers, _ = create_patient(client, db_session)
    doctor_headers, _ = create_doctor(client, db_session)

    assert client.get("/admin/dashboard").status_code == 401
    assert client.get("/admin/dashboard", headers=patient_headers).status_code == 403
    assert client.get("/admin/dashboard", headers=doctor_headers).status_code == 403


def test_admin_can_view_dashboard_users_and_profiles(client, db_session):
    admin_headers = headers_for(client, db_session, "admin@example.com", UserRole.ADMIN)
    patient_headers, _ = create_patient(client, db_session)
    _, doctor = create_doctor(client, db_session)
    appointment = book_appointment(client, patient_headers, doctor["id"])

    dashboard = client.get("/admin/dashboard", headers=admin_headers)
    users = client.get("/admin/users", headers=admin_headers)
    doctors = client.get("/admin/doctors", headers=admin_headers)
    patients = client.get("/admin/patients", headers=admin_headers)
    appointments = client.get("/admin/appointments?status=PENDING", headers=admin_headers)
    detail = client.get(f"/admin/appointments/{appointment['id']}", headers=admin_headers)

    assert dashboard.status_code == 200
    assert dashboard.json()["total_users"] == 3
    assert dashboard.json()["total_patients"] == 1
    assert dashboard.json()["total_doctors"] == 1
    assert dashboard.json()["total_appointments"] == 1
    assert dashboard.json()["appointment_status_counts"] == {"PENDING": 1}
    assert users.status_code == 200
    assert {user["email"] for user in users.json()} == {"admin@example.com", "appointment.patient@example.com", "appointment.doctor@example.com"}
    assert "hashed_password" not in users.json()[0]
    assert doctors.json()[0]["doctor_id"] == doctor["id"]
    assert patients.json()[0]["first_name"] == "Asha"
    assert appointments.json()[0]["id"] == appointment["id"]
    assert detail.json()["patient_id"] == appointment["patient_id"]


def test_admin_can_change_another_user_status_but_not_own_status(client, db_session):
    admin_headers = headers_for(client, db_session, "admin.status@example.com", UserRole.ADMIN)
    target = User(full_name="Target User", email="target@example.com", hashed_password=get_password_hash("Velora@123"), role=UserRole.PATIENT, is_active=True)
    db_session.add(target)
    db_session.commit()

    response = client.patch(f"/admin/users/{target.id}/status", headers=admin_headers, json={"is_active": False})
    admin = db_session.query(User).filter(User.email == "admin.status@example.com").first()
    own_response = client.patch(f"/admin/users/{admin.id}/status", headers=admin_headers, json={"is_active": False})

    assert response.status_code == 200
    assert response.json()["is_active"] is False
    assert own_response.status_code == 400
