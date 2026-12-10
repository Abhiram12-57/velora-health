from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.user import UserCreate, UserUpdate
from app.auth.security import get_password_hash


def get_user_by_email(db: Session, email: str):
    normalized = email.strip().lower() if email else ""
    return db.query(User).filter(User.email.ilike(normalized)).first()


def get_user_by_id(db: Session, user_id: int):
    return db.query(User).filter(User.id == user_id).first()


def create_user(db: Session, user: UserCreate):
    hashed_password = get_password_hash(user.password)
    normalized_email = user.email.strip().lower()

    db_user = User(
        full_name=user.full_name,
        email=normalized_email,
        hashed_password=hashed_password,
        is_verified=False,
    )

    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    return db_user


def update_user_password(db: Session, db_user: User, new_password: str) -> User:
    db_user.hashed_password = get_password_hash(new_password)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


def update_user(db: Session, db_user: User, user_update: UserUpdate):
    update_data = user_update.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"]:
        update_data["email"] = update_data["email"].strip().lower()

    for field, value in update_data.items():
        setattr(db_user, field, value)

    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    return db_user
