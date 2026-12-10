import hashlib
import logging
import secrets
from datetime import datetime, timedelta
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.auth.security import (
    create_access_token,
    create_refresh_token_material,
    hash_refresh_token,
    verify_password,
    verify_refresh_token,
)
from app.core.config import settings
from app.crud.password_reset_token import (
    create_reset_token,
    get_reset_token_by_hash,
    invalidate_all_user_reset_tokens,
    mark_reset_token_used,
)
from app.crud.refresh_session import (
    create_session,
    get_session_by_hash,
    revoke_all_user_sessions,
    revoke_session,
    revoke_token_family,
    update_last_used,
)
from app.crud.user import (
    create_user,
    get_user_by_email,
    get_user_by_id,
    update_user,
    update_user_password,
)
from app.models.user import User
from app.schemas.user import Token, UserCreate, UserLogin, UserUpdate

logger = logging.getLogger(__name__)


def hash_reset_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def register_user(db: Session, user: UserCreate) -> User:
    existing_user = get_user_by_email(db, user.email)

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    return create_user(db, user)


def authenticate_user(db: Session, email: str, password: str) -> User:
    db_user = get_user_by_email(db, email)

    if db_user is None or not verify_password(password, db_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not db_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive",
        )

    return db_user


def _refresh_expiry() -> datetime:
    return datetime.utcnow() + timedelta(days=settings.refresh_token_expire_days)


def _create_token_pair(
    db: Session,
    user: User,
    *,
    token_family: Optional[str] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> Token:
    material = create_refresh_token_material(token_family)
    access_token = create_access_token(
        data={
            "sub": str(user.id),
            "email": user.email,
        }
    )
    create_session(
        db,
        user_id=user.id,
        token_hash=hash_refresh_token(material.raw_token),
        token_family=material.token_family,
        jti=material.jti,
        expires_at=_refresh_expiry(),
        ip_address=ip_address,
        user_agent=user_agent,
    )

    return Token(
        access_token=access_token,
        refresh_token=material.raw_token,
        token_type="bearer",
    )


def login_user(
    db: Session,
    user: UserLogin,
    *,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> Token:
    db_user = authenticate_user(db, user.email, user.password)
    return _create_token_pair(
        db, db_user, ip_address=ip_address, user_agent=user_agent
    )


def login_user_with_username(db: Session, username: str, password: str) -> Token:
    db_user = authenticate_user(db, username, password)
    return _create_token_pair(db, db_user)


def refresh_user_session(
    db: Session,
    refresh_token: str,
    *,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> Token:
    session = get_session_by_hash(db, hash_refresh_token(refresh_token))
    if session is None or not verify_refresh_token(refresh_token, session.token_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    if session.revoked_at is not None:
        revoke_token_family(db, session.token_family)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token replay detected")

    if session.expires_at <= datetime.utcnow():
        revoke_session(db, session)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token expired")

    user = session.user
    if not user.is_active:
        revoke_token_family(db, session.token_family)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account is inactive")

    update_last_used(db, session)
    revoke_session(db, session)
    return _create_token_pair(
        db,
        user,
        token_family=session.token_family,
        ip_address=ip_address,
        user_agent=user_agent,
    )


def logout_user_session(db: Session, refresh_token: str) -> None:
    session = get_session_by_hash(db, hash_refresh_token(refresh_token))
    if session is not None and verify_refresh_token(refresh_token, session.token_hash):
        revoke_session(db, session)


def update_current_user(
    db: Session,
    current_user: User,
    user_update: UserUpdate,
) -> User:
    if user_update.email and user_update.email != current_user.email:
        existing_user = get_user_by_email(db, user_update.email)
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )

    return update_user(db, current_user, user_update)


def request_password_reset(db: Session, email: str) -> str:
    user = get_user_by_email(db, email)

    if user and user.is_active:
        invalidate_all_user_reset_tokens(db, user.id)

        raw_token = secrets.token_urlsafe(32)
        token_hash = hash_reset_token(raw_token)
        expires_at = datetime.utcnow() + timedelta(
            minutes=settings.password_reset_expiry_minutes
        )

        create_reset_token(
            db,
            user_id=user.id,
            token_hash=token_hash,
            expires_at=expires_at,
        )

        from app.services.email_service import send_password_reset_email

        delivery = send_password_reset_email(user.email, raw_token)
        if not delivery.get("sent"):
            # Keep the public response generic, but make an undelivered link unusable.
            reset_record = get_reset_token_by_hash(db, token_hash)
            if reset_record is not None:
                mark_reset_token_used(db, reset_record)

    return "If an account exists for this email, a password reset link has been sent."



def reset_password_with_token(db: Session, token: str, new_password: str) -> str:
    if not token or not token.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token is required",
        )

    token_hash = hash_reset_token(token.strip())
    reset_token = get_reset_token_by_hash(db, token_hash)

    if not reset_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token",
        )

    if reset_token.used_at is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token has already been used",
        )

    if reset_token.expires_at <= datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token has expired",
        )

    user = get_user_by_id(db, reset_token.user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Associated user account is invalid or inactive",
        )

    update_user_password(db, user, new_password)
    mark_reset_token_used(db, reset_token)
    revoke_all_user_sessions(db, user.id)

    return "Password reset successfully. You can now log in."
