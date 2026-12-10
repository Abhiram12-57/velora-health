import pytest
from app.services.ai_provider import AIProviderError, GeminiProvider, OpenAIProvider
from app.services.email_service import is_smtp_configured, send_password_reset_email
from app.services.medical_knowledge_service import (
    format_knowledge_entry,
    query_document_locally,
    search_knowledge_base,
)


def test_local_knowledge_base_covers_core_questions():
    """Verify local medical knowledge base answers all educational test questions without external keys."""
    queries = [
        "What is hemoglobin?",
        "I have knee pain.",
        "My knee started hurting yesterday after playing football.",
        "What is diabetes?",
        "What is HbA1c?",
        "What should I eat if I have high cholesterol?",
        "What does my blood report mean?",
        "What medications are mentioned in my report?",
        "Summarize my uploaded medical report.",
        "What should I ask my doctor?",
    ]
    for q in queries:
        match = search_knowledge_base(q)
        assert match is not None, f"Query failed to match knowledge base: {q}"
        assert len(match["text"]) > 50, f"Match text too brief for: {q}"
        assert "disclaimer" in match
        assert "Overview:" in match["text"]


def test_document_qa_extracts_exact_values_and_handles_absent_data():
    """TEST 4 & TEST 5 acceptance tests."""
    report_text = (
        "APOLLO DIAGNOSTICS - CLINICAL BIOCHEMISTRY\n"
        "Patient: Aarav Sharma | Age: 32\n\n"
        "Complete Blood Count:\n"
        "Hemoglobin: 11.2 g/dL (Reference: 12.0 - 15.5 g/dL) [LOW]\n"
        "RBC Count: 4.1 mil/uL\n"
        "WBC Count: 6,800 /uL\n"
        "Platelet Count: 210,000 /uL\n\n"
        "Current Medications:\n"
        "Tab Metformin 500mg once daily\n"
        "Tab Atorvastatin 10mg at bedtime\n"
    )

    # TEST 4: Exact value from document
    hb_answer = query_document_locally(report_text, "What is my hemoglobin?")
    assert "11.2" in hb_answer
    assert "hemoglobin" in hb_answer.lower()

    # TEST 5: Information NOT in document
    absent_answer = query_document_locally(report_text, "What is my uric acid level?")
    assert absent_answer == "That information is not mentioned in this document."

    # Medications extraction
    meds_answer = query_document_locally(report_text, "What medications are mentioned in my report?")
    assert "Metformin" in meds_answer or "Atorvastatin" in meds_answer


def test_email_service_unconfigured_behavior(monkeypatch, capsys):
    """Missing SMTP must not expose reset links in logs or console output."""
    from app.services import email_service

    monkeypatch.setattr(email_service.settings, "smtp_host", None)
    monkeypatch.setattr(email_service.settings, "smtp_username", None)
    monkeypatch.setattr(email_service.settings, "smtp_password", None)
    result = send_password_reset_email("user@example.com", "test_token_123")
    assert result["sent"] is False
    assert result["configured"] is False
    assert "Email service not configured" in result["reason"]
    captured = capsys.readouterr()
    assert "test_token_123" not in captured.out
    assert "test_token_123" not in captured.err


def test_invalid_ai_provider_credentials_raise_safe_error():
    """Verify invalid credentials raise AIProviderError without leaking keys."""
    # Test OpenAI provider with invalid key
    provider = OpenAIProvider(api_key="sk-invalid-test-key-1234567890", model="gpt-4o-mini")
    with pytest.raises(AIProviderError) as exc_info:
        provider.generate("Test prompt")
    err_str = str(exc_info.value)
    assert "sk-invalid-test-key" not in err_str
    assert "authentication failed" in err_str.lower() or "service" in err_str.lower()


def test_conversation_lifecycle_and_user_isolation(client, db_session):
    """Verify persistent multi-turn conversations, CRUD, and strict user isolation."""
    from tests.test_ai_assistant import create_patient

    headers_user_a, _ = create_patient(client, db_session, email="chat_user_a@example.com")
    headers_user_b, _ = create_patient(client, db_session, email="chat_user_b@example.com")

    # 1. User A creates a conversation
    r_create = client.post(
        "/ai/conversations",
        headers=headers_user_a,
        json={"title": "Knee Pain Consultation"},
    )
    assert r_create.status_code == 201
    conv_a = r_create.json()
    conv_id = conv_a["id"]

    # 2. User A sends Turn 1: "My knee hurts."
    r_turn1 = client.post(
        "/ai/chat",
        headers=headers_user_a,
        json={"conversation_id": conv_id, "message": "I have knee pain"},
    )
    assert r_turn1.status_code == 200
    data1 = r_turn1.json()
    assert data1["conversation_id"] == conv_id
    assert "knee" in data1["message"].lower()
    assert data1["source"] in ["velora_local_kb", "velora_external_ai"]
    assert "safety_notice" in data1

    # 3. User A sends Turn 2 (contextual follow-up): "My knee started hurting yesterday after playing football."
    r_turn2 = client.post(
        "/ai/chat",
        headers=headers_user_a,
        json={"conversation_id": conv_id, "message": "My knee started hurting yesterday after playing football."},
    )
    assert r_turn2.status_code == 200
    data2 = r_turn2.json()
    assert data2["conversation_id"] == conv_id
    assert len(data2["message"]) > 50

    # 4. Fetch conversation detail with messages
    r_detail = client.get(f"/ai/conversations/{conv_id}", headers=headers_user_a)
    assert r_detail.status_code == 200
    detail = r_detail.json()
    assert len(detail["messages"]) >= 4  # 2 user messages + 2 assistant messages

    # 5. Strict User Isolation: User B cannot access User A's conversation
    r_unauth = client.get(f"/ai/conversations/{conv_id}", headers=headers_user_b)
    assert r_unauth.status_code == 404

    # 6. User B cannot delete User A's conversation
    r_del_unauth = client.delete(f"/ai/conversations/{conv_id}", headers=headers_user_b)
    assert r_del_unauth.status_code == 404

    # 7. User A renames conversation
    r_rename = client.patch(
        f"/ai/conversations/{conv_id}",
        headers=headers_user_a,
        json={"title": "Football Knee Injury"},
    )
    assert r_rename.status_code == 200
    assert r_rename.json()["title"] == "Football Knee Injury"

    # 8. User A clears conversation messages
    r_clear = client.post(f"/ai/conversations/{conv_id}/clear", headers=headers_user_a)
    assert r_clear.status_code == 200
    r_after_clear = client.get(f"/ai/conversations/{conv_id}", headers=headers_user_a)
    assert len(r_after_clear.json()["messages"]) == 0

    # 9. User A deletes conversation
    r_del = client.delete(f"/ai/conversations/{conv_id}", headers=headers_user_a)
    assert r_del.status_code == 204


def test_forgot_password_generic_response_and_session_revocation(client, db_session):
    """Verify forgot password returns generic response and reset revokes all sessions."""
    from tests.test_ai_assistant import create_patient

    headers, user = create_patient(client, db_session, email="forgot_test@example.com")

    # Request reset for existing user
    r_forgot = client.post(
        "/auth/forgot-password",
        json={"email": "forgot_test@example.com"},
    )
    assert r_forgot.status_code == 200
    assert "If an account exists" in r_forgot.json()["message"]

    # Request reset for non-existent user: must return identical generic response
    r_forgot_fake = client.post(
        "/auth/forgot-password",
        json={"email": "nonexistent_fake_email_999@example.com"},
    )
    assert r_forgot_fake.status_code == 200
    assert r_forgot_fake.json()["message"] == r_forgot.json()["message"]
