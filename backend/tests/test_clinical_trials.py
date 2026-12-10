import pytest
from app.auth.security import get_password_hash
from app.models.clinical_trial import AdverseEvent, ClinicalTrial, TrialParticipant
from app.models.user import User, UserRole
from app.services.abdm.fhir import FHIRConverter


def get_auth_headers(client, db_session, email="trial.doctor@example.com", password="Password123!", role=UserRole.DOCTOR):
    user = User(
        full_name="Trial User",
        email=email,
        hashed_password=get_password_hash(password),
        role=role,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    res = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_list_and_seed_trials(client, db_session):
    headers = get_auth_headers(client, db_session, "seed.doc@example.com")
    res = client.get("/trials", headers=headers)
    assert res.status_code == 200
    trials = res.json()
    assert len(trials) >= 1

    demo_trial = [t for t in trials if t["trial_id"] == "AIIA-AYU-2026-001"][0]
    assert demo_trial["is_demo"] is True
    assert "All India Institute of Ayurveda" in demo_trial["sponsor"]
    assert demo_trial["study_phase"] == "Phase II"


def test_get_trial_detail_and_kpis(client, db_session):
    headers = get_auth_headers(client, db_session, "kpis.doc@example.com")
    list_res = client.get("/trials", headers=headers)
    trial_id = list_res.json()[0]["id"]

    # 1. Full Detail Dossier
    detail_res = client.get(f"/trials/{trial_id}", headers=headers)
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert len(detail["protocols"]) >= 1
    assert len(detail["sites"]) >= 2
    assert len(detail["deviations"]) >= 1
    assert len(detail["ethics_submissions"]) >= 1
    assert len(detail["regulatory_submissions"]) >= 1
    assert len(detail["adverse_events"]) >= 1

    # Check CTRI & NDCT 2019
    reg = detail["regulatory_submissions"][0]
    assert reg["ctri_registration_number"] is not None
    assert reg["ctri_status"] == "Registered"
    assert reg["ndct_compliance_status"] == "Compliant"

    # 2. KPIs
    kpis_res = client.get(f"/trials/{trial_id}/kpis", headers=headers)
    assert kpis_res.status_code == 200
    kpis = kpis_res.json()
    assert kpis["total_target"] > 0
    assert kpis["total_enrolled"] > 0
    assert kpis["recruitment_rate_percentage"] > 0
    assert kpis["data_quality_score"] > 0
    assert kpis["ethics_status"] == "Approved"


def test_create_trial_role_guard(client, db_session):
    patient_headers = get_auth_headers(client, db_session, "trial.patient@example.com", role=UserRole.PATIENT)
    doctor_headers = get_auth_headers(client, db_session, "lead.investigator@example.com", role=UserRole.DOCTOR)

    payload = {
        "trial_id": "NEW-TRIAL-001",
        "title": "Clinical Investigation of Ayurvedic Formulation",
        "objectives": "Investigate safety and efficacy",
        "study_phase": "Phase I",
        "sponsor": "AIIA",
        "principal_investigator": "Dr. Lead Researcher",
        "target_sample_size": 50,
        "study_duration_months": 6,
    }

    # Patient role is forbidden
    forbidden_res = client.post("/trials", json=payload, headers=patient_headers)
    assert forbidden_res.status_code == 403

    # Doctor/Researcher role is allowed
    allowed_res = client.post("/trials", json=payload, headers=doctor_headers)
    assert allowed_res.status_code == 201
    assert allowed_res.json()["trial_id"] == "NEW-TRIAL-001"

    # A doctor must not be able to mark a trial as demo data, which would
    # make it visible to every researcher and bypass PI ownership checks.
    demo_payload = {**payload, "trial_id": "DOCTOR-DEMO-001", "is_demo": True}
    forbidden_demo = client.post("/trials", json=demo_payload, headers=doctor_headers)
    assert forbidden_demo.status_code == 403

    admin_headers = get_auth_headers(client, db_session, "trial.admin@example.com", role=UserRole.ADMIN)
    admin_demo = client.post("/trials", json={**demo_payload, "trial_id": "ADMIN-DEMO-001"}, headers=admin_headers)
    assert admin_demo.status_code == 201
    assert admin_demo.json()["is_demo"] is True


def test_patient_cannot_read_research_trial_workspace(client, db_session):
    headers = get_auth_headers(client, db_session, "patient.trial.reader@example.com", role=UserRole.PATIENT)
    response = client.get("/trials", headers=headers)
    assert response.status_code == 403


def test_trial_protocol_versions_visits_and_investigator_site_scope(client, db_session):
    headers = get_auth_headers(client, db_session, "workflow.researcher@example.com")
    trial = client.get("/trials", headers=headers).json()[0]
    trial_id = trial["id"]
    detail = client.get(f"/trials/{trial_id}", headers=headers).json()
    site_id = detail["sites"][0]["id"]
    participant = db_session.query(TrialParticipant).filter_by(trial_id=trial_id).first()

    investigator = client.post(f"/trials/{trial_id}/investigators", headers=headers, json={
        "site_id": site_id, "full_name": "Dr Test", "role": "Sub-investigator", "qualification": "MBBS"
    })
    assert investigator.status_code == 201
    assert investigator.json()["trial_id"] == trial_id

    protocol_payload = {"version": "99.1", "primary_endpoints": "Recorded endpoint", "approval_status": "Not submitted"}
    assert client.post(f"/trials/{trial_id}/protocols", headers=headers, json=protocol_payload).status_code == 201
    assert client.post(f"/trials/{trial_id}/protocols", headers=headers, json=protocol_payload).status_code == 409

    visit = client.post(f"/trials/{trial_id}/visits", headers=headers, json={
        "participant_id": participant.id, "visit_name": "Follow-up", "planned_date": "2030-01-01"
    })
    assert visit.status_code == 201
    assert visit.json()["status"] == "Scheduled"
    wrong_participant = client.post(f"/trials/{trial_id}/visits", headers=headers, json={
        "participant_id": 999999, "visit_name": "Invalid", "planned_date": "2030-01-01"
    })
    assert wrong_participant.status_code == 422


def test_ctms_lifecycle_updates_are_trial_scoped_and_audited(client, db_session):
    from app.models.clinical_trial import TrialAuditEvent

    headers = get_auth_headers(client, db_session, "workflow.researcher@example.com")
    created = client.post("/trials", headers=headers, json={
        "trial_id": "LIFECYCLE-PRIVATE-001", "title": "Lifecycle authorization test",
        "objectives": "Verify scoped workflow updates", "principal_investigator": "Dr Workflow",
        "is_demo": False,
    })
    assert created.status_code == 201
    trial = created.json()
    trial_id = trial["id"]
    site = client.post(f"/trials/{trial_id}/sites", headers=headers, json={
        "site_code": "LIFE-01", "facility_name": "Test Facility", "organization": "Velora",
        "city": "Delhi", "state": "Delhi", "investigator_name": "Dr Workflow",
    })
    assert site.status_code == 201
    site_id = site.json()["id"]
    created_participant = client.post(f"/trials/{trial_id}/participants", headers=headers, json={
        "site_id": site_id, "subject_id": "LIFE-P001", "consent_obtained": True,
        "consent_date": "2026-09-30", "screening_status": "Eligible", "study_status": "Enrolled",
    })
    assert created_participant.status_code == 201
    participant = db_session.query(TrialParticipant).filter_by(trial_id=trial_id).first()

    assert client.patch(f"/trials/{trial_id}/sites/{site_id}", headers=headers, json={"status": "Inactive"}).status_code == 200
    assert client.patch(f"/trials/{trial_id}/sites/{site_id}", headers=headers, json={"status": "Active"}).json()["status"] == "Active"
    milestone = client.post(f"/trials/{trial_id}/milestones", headers=headers, json={
        "title": "Database lock", "target_date": "2030-01-01", "status": "Planned",
    })
    assert milestone.status_code == 201
    completed_without_date = client.patch(f"/trials/{trial_id}/milestones/{milestone.json()['id']}", headers=headers, json={"status": "Completed"})
    assert completed_without_date.status_code == 422
    completed = client.patch(f"/trials/{trial_id}/milestones/{milestone.json()['id']}", headers=headers, json={
        "status": "Completed", "completed_date": "2030-01-02",
    })
    assert completed.status_code == 200
    visit = client.post(f"/trials/{trial_id}/visits", headers=headers, json={
        "participant_id": participant.id, "visit_name": "Baseline", "planned_date": "2030-02-01",
    }).json()
    assert client.patch(f"/trials/{trial_id}/visits/{visit['id']}", headers=headers, json={"status": "Completed"}).status_code == 422
    assert client.patch(f"/trials/{trial_id}/visits/{visit['id']}", headers=headers, json={
        "status": "Completed", "actual_date": "2030-02-01",
    }).status_code == 200
    assert client.get(f"/trials/{trial_id}/participants/{participant.id}/timeline", headers=headers).status_code == 200

    ethics = client.post(f"/trials/{trial_id}/ethics-submissions", headers=headers, json={
        "committee_name": "Local IEC", "submission_number": "IEC-LIFE-01", "submitted_date": "2026-09-30", "status": "Draft",
    })
    assert ethics.status_code == 201
    ethics_id = ethics.json()["id"]
    assert client.patch(f"/trials/{trial_id}/ethics-submissions/{ethics_id}", headers=headers, json={"status": "Approved"}).status_code == 422
    assert client.patch(f"/trials/{trial_id}/ethics-submissions/{ethics_id}", headers=headers, json={"status": "Submitted"}).status_code == 200
    assert client.patch(f"/trials/{trial_id}/ethics-submissions/{ethics_id}", headers=headers, json={"status": "Under Review"}).status_code == 200
    assert client.patch(f"/trials/{trial_id}/ethics-submissions/{ethics_id}", headers=headers, json={
        "status": "Approved", "approval_date": "2026-10-01",
    }).status_code == 200

    other_headers = get_auth_headers(client, db_session, "other.lifecycle.researcher@example.com")
    assert client.patch(f"/trials/{trial_id}/sites/{site_id}", headers=other_headers, json={"status": "Inactive"}).status_code == 403
    assert client.patch(f"/trials/{trial_id}/milestones/{milestone.json()['id']}", headers=other_headers, json={"status": "Cancelled"}).status_code == 403
    assert db_session.query(TrialAuditEvent).filter_by(trial_id=trial_id, entity_type="TrialMilestone").count() >= 2


def test_trial_document_upload_grounded_qa_and_cross_trial_scope(client, db_session):
    from PIL import Image, ImageDraw, ImageFont
    from io import BytesIO
    from app.models.clinical_trial import TrialDocument
    from app.services.document_storage import document_storage

    headers = get_auth_headers(client, db_session, "docs.researcher@example.com")
    created_trial = client.post("/trials", headers=headers, json={
        "trial_id": "DOC-OWNED-001", "title": "Document authorization test", "objectives": "Verify trial document access.",
        "principal_investigator": "Dr Test", "is_demo": False,
    })
    assert created_trial.status_code == 201
    trial = created_trial.json()
    image = Image.new("RGB", (1500, 500), "white")
    draw = ImageDraw.Draw(image)
    font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 44)
    draw.text((70, 70), "Trial protocol version 2.1", fill="black", font=font)
    draw.text((70, 170), "Hemoglobin: 11.2 g/dL", fill="black", font=font)
    draw.text((70, 270), "Sample size: 48 participants", fill="black", font=font)
    image_bytes = BytesIO()
    image.save(image_bytes, format="PNG")
    payload = image_bytes.getvalue()
    uploaded = client.post(
        f"/trials/{trial['id']}/documents",
        headers=headers,
        data={"title": "Protocol test", "document_type": "Protocol"},
        files={"file": ("protocol.png", payload, "image/png")},
    )
    assert uploaded.status_code == 201, uploaded.text
    document = uploaded.json()
    assert document["processing_status"] == "completed"
    assert "11.2 g/dL" in document["extracted_text"]
    answer = client.post(f"/trials/{trial['id']}/documents/{document['id']}/questions", headers=headers, json={"question": "What is the hemoglobin?"})
    assert answer.status_code == 200
    assert "11.2 g/dL" in answer.json()["answer"]
    absent = client.post(f"/trials/{trial['id']}/documents/{document['id']}/questions", headers=headers, json={"question": "What is the platelet count?"})
    assert absent.status_code == 200
    assert absent.json()["answer"] == "That information is not mentioned in this document."

    other_headers = get_auth_headers(client, db_session, "other.docs.researcher@example.com")
    denied = client.post(f"/trials/{trial['id']}/documents/{document['id']}/questions", headers=other_headers, json={"question": "What is hemoglobin?"})
    assert denied.status_code == 403

    blank = Image.new("RGB", (1400, 900), "white")
    blank_bytes = BytesIO()
    blank.save(blank_bytes, format="PNG")
    unreadable_upload = client.post(
        f"/trials/{trial['id']}/documents",
        headers=headers,
        data={"title": "Unreadable scan", "document_type": "Other Trial Document"},
        files={"file": ("blank.png", blank_bytes.getvalue(), "image/png")},
    )
    assert unreadable_upload.status_code == 201
    unreadable = unreadable_upload.json()
    assert unreadable["processing_status"] == "failed"
    assert unreadable["extracted_text"] is None
    rejected_question = client.post(
        f"/trials/{trial['id']}/documents/{unreadable['id']}/questions",
        headers=headers,
        json={"question": "Summarize this protocol."},
    )
    assert rejected_question.status_code == 422
    record = db_session.query(TrialDocument).filter_by(id=document["id"]).first()
    if record:
        document_storage.delete(record.file_path)
    unreadable_record = db_session.query(TrialDocument).filter_by(id=unreadable["id"]).first()
    if unreadable_record:
        document_storage.delete(unreadable_record.file_path)


def test_research_ai_queries(client, db_session):
    headers = get_auth_headers(client, db_session, "ai.researcher@example.com")
    list_res = client.get("/trials", headers=headers)
    trial_id = list_res.json()[0]["id"]

    # 1. Summarize Trial
    res1 = client.post(
        "/trials/research-ai",
        json={"trial_id": trial_id, "question": "Summarize this clinical trial."},
        headers=headers,
    )
    assert res1.status_code == 200
    assert "AIIA-AYU-2026-001" in res1.json()["message"]
    assert "All India Institute of Ayurveda" in res1.json()["message"]

    # 2. Enrolled participants
    res2 = client.post(
        "/trials/research-ai",
        json={"trial_id": trial_id, "question": "How many participants are enrolled?"},
        headers=headers,
    )
    assert res2.status_code == 200
    assert "enrolled" in res2.json()["message"].lower()

    # 3. Protocol Deviations
    res3 = client.post(
        "/trials/research-ai",
        json={"trial_id": trial_id, "question": "Which protocol deviations are unresolved?"},
        headers=headers,
    )
    assert res3.status_code == 200
    assert "deviation" in res3.json()["message"].lower()

    # 4. Adverse Events
    res4 = client.post(
        "/trials/research-ai",
        json={"trial_id": trial_id, "question": "What adverse events were reported?"},
        headers=headers,
    )
    assert res4.status_code == 200
    assert "adverse" in res4.json()["message"].lower() or "safety" in res4.json()["message"].lower()


def test_research_ai_unsupported_query_returns_no_unrelated_fallback(client, db_session, monkeypatch):
    from app.models.clinical_trial import TrialAuditEvent
    from app.models.user import User
    from app.services import ai_provider, clinical_trial_service

    headers = get_auth_headers(client, db_session, "unsupported.ai.researcher@example.com")
    trial = client.post("/trials", headers=headers, json={
        "trial_id": "UNSUPPORTED-AI-001", "title": "Unsupported query test",
        "objectives": "Verify that unsupported questions do not receive unrelated trial summaries.",
        "principal_investigator": "Dr Test", "is_demo": False,
    }).json()

    def unavailable_provider():
        raise ai_provider.AIProviderError("No external provider configured", provider="none", status_code=404)

    monkeypatch.setattr(clinical_trial_service, "get_ai_provider", unavailable_provider)
    response = client.post("/trials/research-ai", headers=headers, json={
        "trial_id": trial["id"], "question": "What color were the research monitor's shoes yesterday?",
    })
    assert response.status_code == 200
    assert "not documented" in response.json()["message"].lower()
    assert "no answer was generated" in response.json()["message"].lower()
    assert "participants are enrolled" not in response.json()["message"].lower()

    access = db_session.query(TrialAuditEvent).filter_by(
        trial_id=trial["id"], user_id=db_session.query(User).filter_by(email="unsupported.ai.researcher@example.com").one().id,
        action="RESEARCH_AI_QUERY", entity_type="ClinicalTrial", entity_id=str(trial["id"]),
    ).one()
    assert access.created_at is not None


def test_fhir_and_cdisc_converters(client, db_session):
    # Ensure trial is seeded
    headers = get_auth_headers(client, db_session, "fhir.researcher@example.com")
    client.get("/trials", headers=headers)

    trial = db_session.query(ClinicalTrial).first()
    assert trial is not None

    # Test FHIR ResearchStudy mapping
    study_fhir = FHIRConverter.research_study_to_fhir(trial)
    assert study_fhir["resourceType"] == "ResearchStudy"
    assert study_fhir["title"] == trial.title
    assert study_fhir["sponsor"]["display"] == trial.sponsor

    # Test FHIR ResearchSubject mapping
    participant = db_session.query(TrialParticipant).first()
    assert participant is not None
    subject_fhir = FHIRConverter.research_subject_to_fhir(participant, trial.trial_id)
    assert subject_fhir["resourceType"] == "ResearchSubject"
    assert subject_fhir["identifier"][0]["value"] == participant.subject_id

    # Test CDISC SDTM Demographics (DM) domain mapping
    dm_domain = FHIRConverter.to_cdisc_sdtm_dm(participant, trial.trial_id)
    assert dm_domain["DOMAIN"] == "DM"
    assert dm_domain["STUDYID"] == trial.trial_id
    assert dm_domain["SUBJID"] == participant.subject_id

    # Test CDISC SDTM Adverse Events (AE) domain mapping
    ae = db_session.query(AdverseEvent).first()
    assert ae is not None
    ae_domain = FHIRConverter.to_cdisc_sdtm_ae(ae, trial.trial_id, participant.subject_id)
    assert ae_domain["DOMAIN"] == "AE"
    assert ae_domain["STUDYID"] == trial.trial_id
    assert ae_domain["AETERM"] == ae.term
    assert ae_domain["AESEV"] == "MILD"
