from typing import Optional, Tuple

from fastapi import APIRouter, Depends, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.user import (
    UserCreate,
    UserResponse,
    UserLogin,
    RefreshTokenRequest,
    Token,
)
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.services.auth_service import (
    login_user,
    login_user_with_username,
    logout_user_session,
    refresh_user_session,
    register_user,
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
