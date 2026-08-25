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
