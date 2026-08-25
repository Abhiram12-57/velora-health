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
from app.crud.refresh_session import (
    create_session,
    get_session_by_hash,
    revoke_session,
    revoke_token_family,
    update_last_used,
)
from app.crud.user import create_user, get_user_by_email, update_user
from app.models.user import User
from app.schemas.user import Token, UserCreate, UserLogin, UserUpdate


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
