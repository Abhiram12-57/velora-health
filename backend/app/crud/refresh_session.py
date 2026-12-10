from datetime import datetime
from typing import Optional

from sqlalchemy.orm import Session

from app.models.refresh_session import RefreshSession


def create_session(
    db: Session,
    *,
    user_id: int,
    token_hash: str,
    token_family: str,
    jti: str,
    expires_at: datetime,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> RefreshSession:
    session = RefreshSession(
        user_id=user_id,
        token_hash=token_hash,
        token_family=token_family,
        jti=jti,
        expires_at=expires_at,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def get_session_by_hash(db: Session, token_hash: str) -> Optional[RefreshSession]:
    return db.query(RefreshSession).filter(RefreshSession.token_hash == token_hash).first()


def get_session_by_jti(db: Session, jti: str) -> Optional[RefreshSession]:
    return db.query(RefreshSession).filter(RefreshSession.jti == jti).first()


def update_last_used(db: Session, session: RefreshSession) -> RefreshSession:
    session.last_used_at = datetime.utcnow()
    db.commit()
    db.refresh(session)
    return session


def revoke_session(db: Session, session: RefreshSession) -> RefreshSession:
    if session.revoked_at is None:
        session.revoked_at = datetime.utcnow()
        db.commit()
        db.refresh(session)
    return session


def revoke_token_family(db: Session, token_family: str) -> int:
    now = datetime.utcnow()
    count = (
        db.query(RefreshSession)
        .filter(
            RefreshSession.token_family == token_family,
            RefreshSession.revoked_at.is_(None),
        )
        .update({RefreshSession.revoked_at: now}, synchronize_session=False)
    )
    db.commit()
    return count


def revoke_all_user_sessions(db: Session, user_id: int) -> int:
    now = datetime.utcnow()
    count = (
        db.query(RefreshSession)
        .filter(
            RefreshSession.user_id == user_id,
            RefreshSession.revoked_at.is_(None),
        )
        .update({RefreshSession.revoked_at: now}, synchronize_session=False)
    )
    db.commit()
    return count


def delete_expired_sessions(db: Session, now: Optional[datetime] = None) -> int:
    count = (
        db.query(RefreshSession)
        .filter(RefreshSession.expires_at < (now or datetime.utcnow()))
        .delete(synchronize_session=False)
    )
    db.commit()
    return count
