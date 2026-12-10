import pytest
from app.auth.security import get_password_hash
from app.models.stress_assessment import StressAssessmentQuestion
from app.models.user import User, UserRole


def get_auth_headers(client, email="assessment.patient@example.com", password="Password123!", role="PATIENT"):
    client.post(
        "/auth/register",
        json={
            "full_name": "Assessment Patient",
            "email": email,
            "password": password,
            "role": role,
        },
    )
    res = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_get_assessment_questions(client):
    response = client.get("/assessments/questions")
    assert response.status_code == 200
    questions = response.json()
    assert len(questions) >= 8

    categories = {q["category"] for q in questions}
    assert "Stress" in categories
    assert "Trauma-related symptoms" in categories
    assert "Sleep" in categories
    assert "Emotional wellbeing" in categories
    assert "Lifestyle" in categories
    assert "Social support" in categories
    assert "Work/study pressure" in categories
    assert "Recent life changes" in categories

    for q in questions:
        assert "id" in q
        assert "question" in q
        assert "options" in q
        assert len(q["options"]) >= 2
        for opt in q["options"]:
            assert "label" in opt
            assert "score" in opt


def test_submit_assessment_normal_flow(client):
    headers = get_auth_headers(client, "normal.flow@example.com")
    # Retrieve question list
    q_res = client.get("/assessments/questions")
    questions = q_res.json()

    answers = [
        {
            "question_id": q["id"],
            "category": q["category"],
            "selected_option": q["options"][0]["label"],
            "score_value": q["options"][0]["score"],
            "is_safety_trigger": q["options"][0].get("is_safety_trigger", False),
        }
        for q in questions
    ]

    payload = {
        "assessment_type": "STRESS_TRAUMA_SCREENING",
        "consent_given": True,
        "answers": answers,
    }

    res = client.post("/assessments/submit", json=payload, headers=headers)
    assert res.status_code == 201
    data = res.json()

    assert data["total_score"] == 0
    assert data["severity_level"] == "MINIMAL"
    assert data["high_risk_flag"] is False
    assert data["crisis_support_recommended"] is False
    assert "disclaimer" in data
    assert "NOT a medical or psychiatric diagnosis" in data["disclaimer"]
    assert len(data["category_scores"]) > 0
    assert data["ai_explanation"] is not None


def test_submit_assessment_safety_trigger(client):
    headers = get_auth_headers(client, "safety.flow@example.com")
    q_res = client.get("/assessments/questions")
    questions = q_res.json()

    answers = []
    for q in questions:
        # Choose safety trigger option for trauma safety item
        if q["id"] == "trm_safety":
            trigger_opt = [opt for opt in q["options"] if opt.get("is_safety_trigger")][0]
            answers.append({
                "question_id": q["id"],
                "category": q["category"],
                "selected_option": trigger_opt["label"],
                "score_value": trigger_opt["score"],
                "is_safety_trigger": True,
            })
        else:
            answers.append({
                "question_id": q["id"],
                "category": q["category"],
                "selected_option": q["options"][1]["label"],
                "score_value": q["options"][1]["score"],
                "is_safety_trigger": False,
            })

    payload = {
        "assessment_type": "STRESS_TRAUMA_SCREENING",
        "consent_given": True,
        "answers": answers,
    }

    res = client.post("/assessments/submit", json=payload, headers=headers)
    assert res.status_code == 201
    data = res.json()

    assert data["high_risk_flag"] is True
    assert data["crisis_support_recommended"] is True
    assert data["crisis_helpline_info"] is not None
    assert "14416" in str(data["crisis_helpline_info"])  # Official Tele-MANAS number
    assert "CRITICAL SAFETY GUIDANCE" in data["educational_guidance"]


def test_assessment_history_and_isolation(client):
    patient_headers = get_auth_headers(client, "patient.history@example.com")

    questions = client.get("/assessments/questions").json()
    answers = []
    for question in questions:
        option = question["options"][1] if question["id"] == "str_1" else question["options"][0]
        answers.append({
            "question_id": question["id"], "category": question["category"],
            "selected_option": option["label"], "score_value": option["score"],
            "is_safety_trigger": option.get("is_safety_trigger", False),
        })

    # Submit a complete assessment
    client.post(
        "/assessments/submit",
        json={
            "assessment_type": "STRESS_TRAUMA_SCREENING",
            "consent_given": True,
            "answers": answers,
        },
        headers=patient_headers,
    )

    # 1. Fetch history for patient
    hist_res = client.get("/assessments/history", headers=patient_headers)
    assert hist_res.status_code == 200
    history = hist_res.json()
    assert len(history) >= 1

    first_item = history[0]
    detail_res = client.get(f"/assessments/{first_item['id']}", headers=patient_headers)
    assert detail_res.status_code == 200
    assert detail_res.json()["id"] == first_item["id"]

    # 2. Other user cannot access unauthorized patient's assessment
    other_headers = get_auth_headers(client, "other.patient@example.com")
    forbidden_res = client.get(f"/assessments/{first_item['id']}", headers=other_headers)
    assert forbidden_res.status_code == 403


def test_assessment_requires_auth(client):
    res = client.post("/assessments/submit", json={"answers": []})
    assert res.status_code in (401, 403)


def test_submission_rejects_client_modified_score(client):
    headers = get_auth_headers(client, "tampered.score@example.com")
    question = client.get("/assessments/questions").json()[0]
    option = question["options"][0]
    response = client.post("/assessments/submit", headers=headers, json={
        "consent_given": True,
        "answers": [{
            "question_id": question["id"], "category": question["category"],
            "selected_option": option["label"], "score_value": 3,
            "is_safety_trigger": True,
        }],
    })
    assert response.status_code == 422


def test_submission_requires_every_screening_question(client):
    headers = get_auth_headers(client, "incomplete.assessment@example.com")
    question = client.get("/assessments/questions").json()[0]
    option = question["options"][0]
    response = client.post("/assessments/submit", headers=headers, json={
        "consent_given": True,
        "answers": [{
            "question_id": question["id"], "category": question["category"],
            "selected_option": option["label"], "score_value": option["score"],
            "is_safety_trigger": option.get("is_safety_trigger", False),
        }],
    })
    assert response.status_code == 422


def test_question_bank_is_persisted_and_admin_managed(client, db_session):
    questions = client.get("/assessments/questions")
    assert questions.status_code == 200
    assert len(questions.json()) >= 8
    assert db_session.query(StressAssessmentQuestion).count() == len(questions.json())

    patient_headers = get_auth_headers(client, "patient.question.admin@example.com")
    assert client.get("/assessments/admin/questions", headers=patient_headers).status_code == 403

    admin = User(
        full_name="Question Administrator",
        email="question.admin@example.com",
        hashed_password=get_password_hash("Password123!"),
        role=UserRole.ADMIN,
        is_active=True,
    )
    db_session.add(admin)
    db_session.commit()
    login = client.post("/auth/login", json={"email": admin.email, "password": "Password123!"})
    admin_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    created = client.post("/assessments/admin/questions", headers=admin_headers, json={
        "id": "admin_extra", "category": "Lifestyle", "question": "Do you feel rested after sleep?",
        "options": [{"label": "Yes", "score": 0}, {"label": "No", "score": 2}],
        "order_index": 99,
    })
    assert created.status_code == 201
    assert created.json()["id"] == "admin_extra"
    assert "admin_extra" in {item["id"] for item in client.get("/assessments/questions").json()}

    disabled = client.patch("/assessments/admin/questions/admin_extra", headers=admin_headers, json={"is_active": False})
    assert disabled.status_code == 200
    assert "admin_extra" not in {item["id"] for item in client.get("/assessments/questions").json()}
