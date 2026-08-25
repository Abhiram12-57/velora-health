from dataclasses import dataclass
from datetime import datetime, timedelta
import hashlib
import hmac
import secrets
import uuid
from typing import Optional
from jose import jwt
from passlib.context import CryptContext

from app.core.config import settings

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)


def get_password_hash(password: str):
    return pwd_context.hash(password)


def verify_password(password: str, hashed_password: str):
    return pwd_context.verify(password, hashed_password)


def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(
        minutes=settings.access_token_expire_minutes
    )

    to_encode.update(
        {
            "exp": expire,
            "type": "access",
        }
    )

    return jwt.encode(
        to_encode,
        settings.secret_key,
        algorithm=settings.algorithm,
    )


def create_refresh_token() -> str:
    """Generate an opaque, cryptographically secure refresh-token secret."""
    return secrets.token_urlsafe(64)


def hash_refresh_token(token: str) -> str:
    """Hash a high-entropy opaque token for indexed lookup.

    The token is generated with 384 bits of entropy, so SHA-256 is not used as
    password hashing: offline guessing is computationally infeasible. Its fixed
    length supports a unique indexed lookup without retaining the raw secret.
    """
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def verify_refresh_token(token: str, token_hash: str) -> bool:
    """Compare an opaque token to its stored hash in constant time."""
    return hmac.compare_digest(hash_refresh_token(token), token_hash)


@dataclass(frozen=True)
class RefreshTokenMaterial:
    """Sensitive issuance data that is persisted only as a token hash."""

    raw_token: str
    token_family: str
    jti: str


def create_refresh_token_material(token_family: Optional[str] = None) -> RefreshTokenMaterial:
    """Issue a new opaque token and identifiers for creation or rotation."""
    return RefreshTokenMaterial(
        raw_token=create_refresh_token(),
        token_family=token_family or str(uuid.uuid4()),
        jti=str(uuid.uuid4()),
    )
