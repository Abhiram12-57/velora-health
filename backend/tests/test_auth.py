from datetime import datetime, timedelta

from app.models.refresh_session import RefreshSession


def register_user(client, email="patient@example.com", password="Velora@123"):
    return client.post(
        "/auth/register",
        json={"full_name": "Velora Patient", "email": email, "password": password},
    )


def login_user(client, email="patient@example.com", password="Velora@123"):
    return client.post("/auth/login", json={"email": email, "password": password})


def create_login(client):
    register_user(client)
    response = login_user(client)
    assert response.status_code == 200
    return response.json()


def test_register_user(client):
    response = register_user(client)
    assert response.status_code == 201
    assert response.json()["email"] == "patient@example.com"


def test_register_rejects_an_invalid_password(client):
    response = register_user(client, password="short")
    assert response.status_code == 422


def test_register_rejects_duplicate_email(client):
    assert register_user(client).status_code == 201
    assert register_user(client).status_code == 400


def test_login_issues_access_and_refresh_tokens(client):
    tokens = create_login(client)
    assert tokens["token_type"] == "bearer"
    assert tokens["access_token"]
    assert tokens["refresh_token"]


def test_wrong_password_does_not_create_session(client, db_session):
    assert register_user(client).status_code == 201

    response = login_user(client, password="WrongPassword123!")

    assert response.status_code == 401
    assert db_session.query(RefreshSession).count() == 0


def test_unknown_email_does_not_create_session(client, db_session):
    response = login_user(client, email="unknown@example.com")

    assert response.status_code == 401
    assert db_session.query(RefreshSession).count() == 0


def test_refresh_rotates_tokens(client):
    original = create_login(client)
    response = client.post("/auth/refresh", json={"refresh_token": original["refresh_token"]})
    assert response.status_code == 200
    rotated = response.json()
    assert rotated["refresh_token"] != original["refresh_token"]
    assert rotated["access_token"]


def test_refresh_replay_revokes_token_family(client):
    original = create_login(client)
    rotated = client.post("/auth/refresh", json={"refresh_token": original["refresh_token"]}).json()
    replay = client.post("/auth/refresh", json={"refresh_token": original["refresh_token"]})
    assert replay.status_code == 401
    rejected_replacement = client.post("/auth/refresh", json={"refresh_token": rotated["refresh_token"]})
    assert rejected_replacement.status_code == 401


def test_logout_revokes_refresh_token(client):
    tokens = create_login(client)
    logout = client.post("/auth/logout", json={"refresh_token": tokens["refresh_token"]})
    assert logout.status_code == 204
    refresh = client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert refresh.status_code == 401


def test_expired_refresh_token_is_rejected(client, db_session):
    tokens = create_login(client)
    session = db_session.query(RefreshSession).one()
    session.expires_at = datetime.utcnow() - timedelta(seconds=1)
    db_session.commit()
    response = client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert response.status_code == 401


def test_auth_me_with_access_token(client):
    tokens = create_login(client)
    response = client.get("/auth/me", headers={"Authorization": f"Bearer {tokens['access_token']}"})
    assert response.status_code == 200
    assert response.json()["email"] == "patient@example.com"


def test_auth_me_requires_access_token(client):
    assert client.get("/auth/me").status_code == 401


def test_forgot_password_generic_response(client):
    # Registered email
    register_user(client, email="registered@example.com")
    res1 = client.post("/auth/forgot-password", json={"email": "registered@example.com"})
    assert res1.status_code == 200
    assert res1.json()["message"] == "If an account exists for this email, a password reset link has been sent."

    # Nonexistent email
    res2 = client.post("/auth/forgot-password", json={"email": "nonexistent@example.com"})
    assert res2.status_code == 200
    assert res2.json()["message"] == "If an account exists for this email, a password reset link has been sent."


def test_full_password_reset_flow(client, db_session):
    from app.models.password_reset_token import PasswordResetToken
    from app.services.auth_service import hash_reset_token

    email = "resetflow@example.com"
    old_pw = "OldPassword123!"
    new_pw = "NewPassword123!"

    register_user(client, email=email, password=old_pw)

    # 1. Login with old password works
    login1 = login_user(client, email=email, password=old_pw)
    assert login1.status_code == 200

    # 2. Request forgot password
    client.post("/auth/forgot-password", json={"email": email})

    # Retrieve generated token hash from DB
    reset_record = db_session.query(PasswordResetToken).one()
    assert reset_record.used_at is None
    from app.core.config import settings
    remaining_minutes = (reset_record.expires_at - datetime.utcnow()).total_seconds() / 60
    assert settings.password_reset_expiry_minutes - 1 <= remaining_minutes <= settings.password_reset_expiry_minutes

    # We test with valid token by creating known token
    from app.services.auth_service import request_password_reset
    request_password_reset(db_session, email)

    latest_token_record = (
        db_session.query(PasswordResetToken)
        .order_by(PasswordResetToken.id.desc())
        .first()
    )
    assert latest_token_record is not None

    # For testing, directly reset using exact hash helper mechanism
    import secrets
    raw_test_token = secrets.token_urlsafe(32)
    latest_token_record.token_hash = hash_reset_token(raw_test_token)
    db_session.commit()

    # 3. Perform reset
    reset_res = client.post(
        "/auth/reset-password",
        json={"token": raw_test_token, "new_password": new_pw},
    )
    assert reset_res.status_code == 200
    assert reset_res.json()["message"] == "Password reset successfully. You can now log in."

    # 4. Login with NEW password works
    login2 = login_user(client, email=email, password=new_pw)
    assert login2.status_code == 200

    # 5. Login with OLD password fails
    login_old = login_user(client, email=email, password=old_pw)
    assert login_old.status_code == 401

    # 6. Reusing token fails
    reuse_res = client.post(
        "/auth/reset-password",
        json={"token": raw_test_token, "new_password": "AnotherPassword123!"},
    )
    assert reuse_res.status_code == 400


def test_invalid_and_expired_reset_tokens(client, db_session):
    from app.models.password_reset_token import PasswordResetToken
    from app.services.auth_service import hash_reset_token

    register_user(client, email="expired@example.com")
    client.post("/auth/forgot-password", json={"email": "expired@example.com"})

    token_rec = db_session.query(PasswordResetToken).first()
    import secrets
    raw_token = secrets.token_urlsafe(32)
    token_rec.token_hash = hash_reset_token(raw_token)
    token_rec.expires_at = datetime.utcnow() - timedelta(minutes=1)
    db_session.commit()

    # Expired token
    res_expired = client.post("/auth/reset-password", json={"token": raw_token, "new_password": "NewPassword123!"})
    assert res_expired.status_code == 400

    # Invalid token
    res_invalid = client.post("/auth/reset-password", json={"token": "totally_invalid_token", "new_password": "NewPassword123!"})
    assert res_invalid.status_code == 400
