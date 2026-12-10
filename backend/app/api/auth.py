from typing import List, Optional, Tuple

from fastapi import APIRouter, Depends, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.user import (
    ForgotPasswordRequest,
    GenericResponse,
    RefreshTokenRequest,
    ResetPasswordRequest,
    Token,
    UserCreate,
    UserLogin,
    UserResponse,
    UserSessionResponse,
)

from app.auth.dependencies import get_current_user
from app.models.user import User
from app.services.auth_service import (
    login_user,
    login_user_with_username,
    logout_user_session,
    refresh_user_session,
    register_user,
    request_password_reset,
    reset_password_with_token,
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


def request_metadata(request: Request) -> Tuple[Optional[str], Optional[str]]:
    client_host = request.client.host if request.client else None
    return client_host, request.headers.get("user-agent")


# -------------------------------
# Register
# -------------------------------
@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    user: UserCreate,
    db: Session = Depends(get_db),
):
    return register_user(db, user)


# -------------------------------
# Login (JSON)
# For your Next.js frontend
# -------------------------------
@router.post(
    "/login",
    response_model=Token,
)
def login(
    user: UserLogin,
    request: Request,
    db: Session = Depends(get_db),
):
    ip_address, user_agent = request_metadata(request)
    return login_user(
        db,
        user,
        ip_address=ip_address,
        user_agent=user_agent,
    )


# -------------------------------
# OAuth2 Token Endpoint
# For Swagger Authorization
# -------------------------------
@router.post(
    "/token",
    response_model=Token,
)
def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    return login_user_with_username(
        db,
        form_data.username,
        form_data.password,
    )


@router.post(
    "/refresh",
    response_model=Token,
)
def refresh(
    token_request: RefreshTokenRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    ip_address, user_agent = request_metadata(request)
    return refresh_user_session(
        db,
        token_request.refresh_token,
        ip_address=ip_address,
        user_agent=user_agent,
    )


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
)
def logout(
    token_request: RefreshTokenRequest,
    db: Session = Depends(get_db),
):
    logout_user_session(db, token_request.refresh_token)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# -------------------------------
# Password Recovery
# -------------------------------
@router.post(
    "/forgot-password",
    response_model=GenericResponse,
)
def forgot_password(
    request_data: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    msg = request_password_reset(db, request_data.email)
    return GenericResponse(message=msg)


@router.post(
    "/reset-password",
    response_model=GenericResponse,
)
def reset_password(
    request_data: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    msg = reset_password_with_token(
        db,
        token=request_data.token,
        new_password=request_data.new_password,
    )
    return GenericResponse(message=msg)


# -------------------------------
# Protected Route
# -------------------------------
@router.get(
    "/me",
    response_model=UserResponse,
)
def read_current_user(
    current_user: User = Depends(get_current_user),
):
    return current_user


# -------------------------------
# Privacy Center: Active Sessions & Account Lifecycle
# -------------------------------
@router.get(
    "/sessions",
    response_model=List[UserSessionResponse],
    summary="List active sessions for current user",
)
def list_user_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from datetime import datetime
    from app.models.refresh_session import RefreshSession
    sessions = (
        db.query(RefreshSession)
        .filter(RefreshSession.user_id == current_user.id)
        .order_by(RefreshSession.created_at.desc())
        .limit(20)
        .all()
    )
    now = datetime.utcnow()
    return [
        UserSessionResponse(
            id=s.id,
            ip_address=s.ip_address,
            user_agent=s.user_agent,
            created_at=s.created_at,
            last_used_at=s.last_used_at,
            expires_at=s.expires_at,
            is_active=(s.revoked_at is None and s.expires_at > now),
        )
        for s in sessions
    ]


@router.delete(
    "/sessions/{session_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Revoke a specific active session",
)
def revoke_specific_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.refresh_session import RefreshSession
    from app.crud.refresh_session import revoke_session
    s = (
        db.query(RefreshSession)
        .filter(RefreshSession.id == session_id, RefreshSession.user_id == current_user.id)
        .first()
    )
    if s:
        revoke_session(db, s)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete(
    "/me",
    response_model=GenericResponse,
    summary="Deactivate account and revoke all active sessions",
)
def deactivate_account(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.crud.refresh_session import revoke_all_user_sessions
    current_user.is_active = False
    db.add(current_user)
    db.commit()
    revoke_all_user_sessions(db, current_user.id)
    return GenericResponse(message="Your account has been deactivated and all active sessions terminated.")

