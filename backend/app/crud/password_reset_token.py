from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session

from app.models.password_reset_token import PasswordResetToken


def create_reset_token(
    db: Session,
    *,
    user_id: int,
    token_hash: str,
    expires_at: datetime,
) -> PasswordResetToken:
    db_token = PasswordResetToken(
        user_id=user_id,
        token_hash=token_hash,
        expires_at=expires_at,
    )
    db.add(db_token)
    db.commit()
    db.refresh(db_token)
    return db_token


def get_reset_token_by_hash(db: Session, token_hash: str) -> Optional[PasswordResetToken]:
    return (
        db.query(PasswordResetToken)
        .filter(PasswordResetToken.token_hash == token_hash)
        .first()
    )


def mark_reset_token_used(db: Session, reset_token: PasswordResetToken) -> PasswordResetToken:
    reset_token.used_at = datetime.utcnow()
    db.commit()
    db.refresh(reset_token)
    return reset_token


def invalidate_all_user_reset_tokens(db: Session, user_id: int) -> int:
    now = datetime.utcnow()
    count = (
        db.query(PasswordResetToken)
        .filter(
            PasswordResetToken.user_id == user_id,
            PasswordResetToken.used_at.is_(None),
        )
        .update({PasswordResetToken.used_at: now}, synchronize_session=False)
    )
    db.commit()
    return count

