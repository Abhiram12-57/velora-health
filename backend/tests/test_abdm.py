"""Automated test suite for ABDM integration layer."""
from datetime import date, datetime, timedelta
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.abdm import (
    AbdmAuditEvent,
    AbdmConsent,
    AbdmPatientLink,
    AbdmRecordReference,
)
from app.models.appointment import Appointment, AppointmentStatus, MeetingType
from app.models.doctor import Doctor
from app.models.medical_record import MedicalRecord
from app.models.patient import Patient
from app.models.prescription import Prescription, PrescriptionItem
from app.models.user import User, UserRole
from app.services.abdm.config import ABDMConfig
from app.services.abdm.fhir import fhir_converter
from app.services.abdm.hfr import hfr_service
from app.services.abdm.hpr import hpr_service
from app.services.abdm.uhi import uhi_adapter
from app.auth.security import create_access_token


@pytest.fixture
def test_users(db_session: Session):
    # Patient user
    patient_user = User(
        full_name="Rohan Verma",
        email="rohan.verma@example.com",
        hashed_password="fakehashpassword",
        role=UserRole.PATIENT,
        is_active=True,
    )
    db_session.add(patient_user)
    db_session.flush()

    patient = Patient(
        user_id=patient_user.id,
        first_name="Rohan",
        last_name="Verma",
        date_of_birth=date(1990, 5, 15),
        gender="Male",
        blood_group="O+",
        phone="+919876543210",
        address="B-42 Defence Colony",
        city="New Delhi",
        state="Delhi",
        country="India",
        postal_code="110024",
    )
    db_session.add(patient)

    # Doctor user
    doctor_user = User(
        full_name="Dr. Ananya Sen",
        email="ananya.sen@example.com",
        hashed_password="fakehashpassword",
        role=UserRole.DOCTOR,
        is_active=True,
    )
    db_session.add(doctor_user)
    db_session.flush()

    doctor = Doctor(
        user_id=doctor_user.id,
        specialization="Cardiology",
        qualification="MBBS, MD",
        years_of_experience=12,
        medical_license_number="DMC-10928",
        hospital_name="Velora Heart Centre",
        consultation_fee=1000.0,
        phone="+919811122233",
    )
    db_session.add(doctor)

    # Second patient for ownership tests
    patient_user_2 = User(
        full_name="Meera Kapoor",
        email="meera.kapoor@example.com",
        hashed_password="fakehashpassword",
        role=UserRole.PATIENT,
        is_active=True,
    )
    db_session.add(patient_user_2)
    db_session.flush()

    patient_2 = Patient(
        user_id=patient_user_2.id,
        first_name="Meera",
        last_name="Kapoor",
        date_of_birth=date(1994, 8, 20),
        gender="Female",
        blood_group="B+",
        phone="+919876543299",
    )
    db_session.add(patient_2)

    db_session.commit()
    db_session.refresh(patient_user)
    db_session.refresh(patient)
    db_session.refresh(doctor_user)
    db_session.refresh(doctor)
    db_session.refresh(patient_user_2)
    db_session.refresh(patient_2)

    return {
        "patient_user": patient_user,
        "patient": patient,
        "doctor_user": doctor_user,
        "doctor": doctor,
        "patient_user_2": patient_user_2,
        "patient_2": patient_2,
    }


def auth_header_for(user: User) -> dict:
    token = create_access_token(data={"sub": str(user.id), "role": user.role.value})
    return {"Authorization": f"Bearer {token}"}


# -------------------------------------------------------------
# 1. ABDM Configuration & Status Endpoint Tests
# -------------------------------------------------------------
def test_abdm_system_status(client: TestClient):
    res = client.get("/abdm/status")
    assert res.status_code == 200
    data = res.json()
    assert "mode" in data
    assert "status" in data
    assert "components" in data
    assert "abha" in data["components"]
    assert "consent" in data["components"]
    assert "health_records" in data["components"]
    assert "hfr" in data["components"]
    assert "hpr" in data["components"]
    assert "uhi" in data["components"]
    # Strict check: NEVER claim certification
    assert data["certification_status"] == "Not Certified"
    assert "M1_Identity" in data["milestones"]
    assert "M2_HIP" in data["milestones"]
    assert "M3_HIU" in data["milestones"]


# -------------------------------------------------------------
# 2. ABHA Connection & Voluntary Participation Tests
# -------------------------------------------------------------
def test_abha_status_disconnected_initially(client: TestClient, test_users):
    headers = auth_header_for(test_users["patient_user"])
    res = client.get("/abdm/abha/status", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["is_connected"] is False
    assert "strictly voluntary" in data["voluntary_notice"].lower()


def test_abha_link_flow_and_unlink(client: TestClient, test_users):
    headers = auth_header_for(test_users["patient_user"])

    # 1. Initiate OTP
    init_res = client.post(
        "/abdm/abha/init",
        headers=headers,
        json={"auth_method": "MOBILE_OTP", "value": "+919876543210"},
    )
    assert init_res.status_code == 200
    init_data = init_res.json()
    txn_id = init_data["transaction_id"]
    assert txn_id is not None

    # 2. Verify with valid sandbox OTP
    verify_res = client.post(
        "/abdm/abha/verify",
        headers=headers,
        json={
            "transaction_id": txn_id,
            "otp": "123456",
            "abha_address_preference": "rohan.verma",
        },
    )
    assert verify_res.status_code == 200
    verify_data = verify_res.json()
    assert verify_data["success"] is True
    assert "rohan.verma@sbx" in verify_data["abha_address"]
    assert "XXXX" in verify_data["abha_number"]  # Masked

    # 3. Status now connected
    status_res = client.get("/abdm/abha/status", headers=headers)
    assert status_res.status_code == 200
    assert status_res.json()["is_connected"] is True
    assert status_res.json()["abha_address"] == "rohan.verma@sbx"

    # 4. Unlink
    unlink_res = client.post("/abdm/abha/unlink", headers=headers)
    assert unlink_res.status_code == 200

    # 5. Status back to disconnected
    status_res_2 = client.get("/abdm/abha/status", headers=headers)
    assert status_res_2.json()["is_connected"] is False


def test_abha_invalid_otp(client: TestClient, test_users):
    headers = auth_header_for(test_users["patient_user"])
    res = client.post(
        "/abdm/abha/verify",
        headers=headers,
        json={"transaction_id": "test_txn", "otp": "999999"},
    )
    assert res.status_code == 400
    assert "Invalid OTP" in res.json()["detail"]


# -------------------------------------------------------------
# 3. Consent Management Tests (Granular, Duration, Revoke)
# -------------------------------------------------------------
def test_consent_request_lifecycle(client: TestClient, test_users):
    headers = auth_header_for(test_users["patient_user"])

    # 1. List requests
    list_res = client.get("/abdm/consent/requests", headers=headers)
    assert list_res.status_code == 200
    requests = list_res.json()
    assert len(requests) >= 1
    req_id = requests[0]["consent_request_id"]

    # 2. Grant consent with granular category selection
    grant_res = client.post(
        f"/abdm/consent/requests/{req_id}/grant",
        headers=headers,
        json={
            "selected_categories": ["Prescription", "DiagnosticReport"],
            "duration": "48_HOURS",
        },
    )
    assert grant_res.status_code == 200
    granted = grant_res.json()
    assert granted["status"] == "GRANTED"
    assert granted["consent_artefact_id"] is not None
    assert granted["categories"] == ["Prescription", "DiagnosticReport"]

    # 3. Revoke consent
    revoke_res = client.post(f"/abdm/consent/requests/{req_id}/revoke", headers=headers)
    assert revoke_res.status_code == 200
    revoked = revoke_res.json()
    assert revoked["status"] == "REVOKED"


def test_consent_deny_flow(client: TestClient, test_users):
    headers = auth_header_for(test_users["patient_user"])
    list_res = client.get("/abdm/consent/requests", headers=headers)
    requests = list_res.json()
    # Find a request in REQUESTED status
    req = next((r for r in requests if r["status"] == "REQUESTED"), None)
    if not req:
        return

    deny_res = client.post(
        f"/abdm/consent/requests/{req['consent_request_id']}/deny",
        headers=headers,
        json={"reason": "Not comfortable sharing at this time"},
    )
    assert deny_res.status_code == 200
    assert deny_res.json()["status"] == "DENIED"


def test_consent_cannot_grant_empty_categories(client: TestClient, test_users):
    headers = auth_header_for(test_users["patient_user"])
    list_res = client.get("/abdm/consent/requests", headers=headers)
    req_id = list_res.json()[0]["consent_request_id"]

    grant_res = client.post(
        f"/abdm/consent/requests/{req_id}/grant",
        headers=headers,
        json={"selected_categories": [], "duration": "24_HOURS"},
    )
    assert grant_res.status_code == 400


# -------------------------------------------------------------
# 4. Patient Isolation & Ownership Security
# -------------------------------------------------------------
def test_patient_cannot_access_other_patient_consent(client: TestClient, test_users):
    # Patient 1 has consents
    headers_1 = auth_header_for(test_users["patient_user"])
    req_1_id = client.get("/abdm/consent/requests", headers=headers_1).json()[0]["consent_request_id"]

    # Patient 2 tries to grant Patient 1's consent
    headers_2 = auth_header_for(test_users["patient_user_2"])
    res = client.post(
        f"/abdm/consent/requests/{req_1_id}/grant",
        headers=headers_2,
        json={"selected_categories": ["Prescription"], "duration": "24_HOURS"},
    )
    assert res.status_code == 404


# -------------------------------------------------------------
# 5. Unified Health Timeline & Provenance Tests
# -------------------------------------------------------------
def test_unified_timeline_provenance(client: TestClient, test_users, db_session: Session):
    patient = test_users["patient"]
    doctor = test_users["doctor"]

    # Create a native Velora consultation
    appt = Appointment(
        patient_id=patient.id,
        doctor_id=doctor.id,
        appointment_date=date.today(),
        appointment_start=datetime.now().time(),
        appointment_end=datetime.now().time(),
        status=AppointmentStatus.COMPLETED,
        meeting_type=MeetingType.IN_PERSON,
        reason="Chest discomfort follow up",
    )
    db_session.add(appt)
    db_session.flush()

    record = MedicalRecord(
        patient_id=patient.id,
        doctor_id=doctor.id,
        appointment_id=appt.id,
        chief_complaint="Chest discomfort",
        diagnosis="Benign Palpitations",
        treatment_plan="Lifestyle modifications and hydration",
        medications="None",
        doctor_notes="ECG normal",
    )
    db_session.add(record)
    db_session.commit()

    headers = auth_header_for(test_users["patient_user"])
    res = client.get("/abdm/records/unified-timeline", headers=headers)
    assert res.status_code == 200
    timeline = res.json()
    assert len(timeline) >= 2

    # Check that both VELORA native and ABDM external records exist
    origins = [item["source_origin"] for item in timeline]
    assert "VELORA" in origins
    assert "ABDM" in origins

    # Check ABDM item has provenance
    abdm_item = next(item for item in timeline if item["source_origin"] == "ABDM")
    assert abdm_item["provenance"] is not None
    assert "Apollo" in abdm_item["provenance"]["source_facility"] or "Max" in abdm_item["provenance"]["source_facility"]
    assert abdm_item["provenance"]["external_identifier"] is not None


# -------------------------------------------------------------
# 6. Canonical FHIR Resource Transformation Tests
# -------------------------------------------------------------
def test_fhir_patient_transformation(test_users):
    patient = test_users["patient"]
    fhir_pat = fhir_converter.patient_to_fhir(
        patient,
        abha_number="91-1234-5678-9012",
        abha_address="rohan@abdm",
    )
    assert fhir_pat["resourceType"] == "Patient"
    assert fhir_pat["name"][0]["family"] == "Verma"
    assert fhir_pat["gender"] == "male"
    identifiers = [i["value"] for i in fhir_pat["identifier"]]
    assert "91-1234-5678-9012" in identifiers
    assert "rohan@abdm" in identifiers


def test_fhir_doctor_transformation(test_users):
    doctor = test_users["doctor"]
    fhir_doc = fhir_converter.doctor_to_fhir(doctor)
    assert fhir_doc["resourceType"] == "Practitioner"
    assert "Ananya Sen" in fhir_doc["name"][0]["text"]
    assert fhir_doc["identifier"][0]["value"] == "DMC-10928"


def test_fhir_prescription_transformation(test_users, db_session: Session):
    patient = test_users["patient"]
    doctor = test_users["doctor"]

    appt = Appointment(
        patient_id=patient.id,
        doctor_id=doctor.id,
        appointment_date=date.today(),
        appointment_start=datetime.now().time(),
        appointment_end=datetime.now().time(),
        status=AppointmentStatus.COMPLETED,
        meeting_type=MeetingType.IN_PERSON,
        reason="Prescription test",
    )
    db_session.add(appt)
    db_session.flush()

    rec = MedicalRecord(
        patient_id=patient.id,
        doctor_id=doctor.id,
        appointment_id=appt.id,
        chief_complaint="Fever",
        diagnosis="Viral Pharyngitis",
        treatment_plan="Rest and hydration",
    )
    db_session.add(rec)
    db_session.flush()

    rx = Prescription(
        medical_record_id=rec.id,
        patient_id=patient.id,
        doctor_id=doctor.id,
        notes="Take with food",
    )
    db_session.add(rx)
    db_session.flush()

    item = PrescriptionItem(
        prescription_id=rx.id,
        medicine_name="Paracetamol 650mg",
        dosage="1 tablet",
        frequency="TDS (three times a day)",
        duration_days=3,
        route="Oral",
        instructions="After food",
        quantity=9,
    )
    db_session.add(item)
    db_session.commit()
    db_session.refresh(rx)

    fhir_rx = fhir_converter.prescription_to_fhir(rx)
    assert fhir_rx["resourceType"] == "Bundle"
    assert len(fhir_rx["entry"]) == 1
    med_res = fhir_rx["entry"][0]["resource"]
    assert med_res["resourceType"] == "MedicationRequest"
    assert med_res["medicationCodeableConcept"]["text"] == "Paracetamol 650mg"


# -------------------------------------------------------------
# 7. Registries: HFR & HPR Discovery & Demo Data Labeling
# -------------------------------------------------------------
def test_hfr_facility_discovery(client: TestClient, test_users):
    headers = auth_header_for(test_users["patient_user"])
    res = client.get("/abdm/facilities/search?type=Hospital", headers=headers)
    assert res.status_code == 200
    facilities = res.json()
    assert len(facilities) > 0
    # Check DEMO DATA labeling is applied when offline/mock
    assert facilities[0]["is_demo_data"] is True
    assert "facility_name" in facilities[0]
    assert "hfr_id" in facilities[0]


def test_hpr_doctor_discovery(client: TestClient, test_users):
    headers = auth_header_for(test_users["patient_user"])
    res = client.get("/abdm/professionals/search?system=Allopathy", headers=headers)
    assert res.status_code == 200
    docs = res.json()
    assert len(docs) > 0
    assert docs[0]["is_demo_data"] is True
    assert docs[0]["system_of_medicine"] == "Allopathy"


# -------------------------------------------------------------
# 8. UHI Services Discovery & Booking Adapter
# -------------------------------------------------------------
def test_uhi_services_discovery_and_booking(client: TestClient, test_users):
    headers = auth_header_for(test_users["patient_user"])
    srv_res = client.get("/abdm/uhi/services", headers=headers)
    assert srv_res.status_code == 200
    services = srv_res.json()
    assert len(services) > 0

    book_res = client.post(
        "/abdm/uhi/appointment/book",
        headers=headers,
        json={
            "service_id": services[0]["service_id"],
            "slot_id": "slot_0900_0930",
            "patient_abha_address": "rohan.verma@sbx",
            "reason": "Routine cardiac checkup",
        },
    )
    assert book_res.status_code == 200
    booking = book_res.json()
    assert booking["status"] == "CONFIRMED"
    assert "order_id" in booking
