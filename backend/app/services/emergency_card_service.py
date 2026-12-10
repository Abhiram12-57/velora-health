from __future__ import annotations

import hashlib
import re
import secrets
from datetime import date, datetime, timedelta
from typing import Any

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.abdm import AbdmAuditEvent
from app.models.emergency_card import EmergencyCard
from app.models.patient import Patient
from app.models.prescription import Prescription, PrescriptionItem
from app.models.user import User
from app.schemas.emergency_card import EmergencyCardFields, EmergencyCardUpdate

TOKEN_PATTERN = re.compile(r"^[A-Za-z0-9_-]{40,64}$")
DEFAULT_FIELDS = EmergencyCardFields().model_dump()


def hash_emergency_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _owned_patient(db: Session, user: User) -> Patient:
    patient = db.query(Patient).filter(Patient.user_id == user.id).first()
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient profile not found.")
    return patient


def _get_card(db: Session, patient_id: int) -> EmergencyCard | None:
    return db.query(EmergencyCard).filter(EmergencyCard.patient_id == patient_id).first()


def _audit(
    db: Session,
    *,
    user_id: int | None,
    patient_id: int,
    card_id: int,
    action: str,
    shared_fields: dict[str, bool] | None = None,
) -> None:
    db.add(
        AbdmAuditEvent(
            event_type="EMERGENCY_CARD",
            patient_id=patient_id,
            user_id=user_id,
            action=action,
            resource_type="EmergencyCard",
            resource_id=str(card_id),
            status="SUCCESS",
            details={
                "selected_fields": [
                    name for name, selected in (shared_fields or {}).items() if selected
                ]
            },
        )
    )


def _management_response(card: EmergencyCard | None) -> dict[str, Any]:
    return {
        "has_card": card is not None,
        "status": card.status if card else "disabled",
        "shared_fields": card.shared_fields if card else DEFAULT_FIELDS,
        "important_notes": card.important_notes if card else None,
        "updated_at": card.updated_at if card else None,
    }


def get_emergency_card(db: Session, user: User) -> dict[str, Any]:
    patient = _owned_patient(db, user)
    return _management_response(_get_card(db, patient.id))


def update_emergency_card(
    db: Session,
    user: User,
    payload: EmergencyCardUpdate,
) -> dict[str, Any]:
    patient = _owned_patient(db, user)
    card = _get_card(db, patient.id)
    is_new = card is None
    if card is None:
        card = EmergencyCard(patient_id=patient.id, status="disabled")
        db.add(card)
        db.flush()

    card.shared_fields = payload.shared_fields.model_dump()
    card.important_notes = payload.important_notes
    card.updated_at = datetime.utcnow()
    if is_new:
        _audit(
            db,
            user_id=user.id,
            patient_id=patient.id,
            card_id=card.id,
            action="CREATED",
            shared_fields=card.shared_fields,
        )
    _audit(
        db,
        user_id=user.id,
        patient_id=patient.id,
        card_id=card.id,
        action="UPDATED",
        shared_fields=card.shared_fields,
    )
    db.commit()
    db.refresh(card)
    return _management_response(card)


def _new_token() -> str:
    return secrets.token_urlsafe(32)


def _generated_response(card: EmergencyCard, raw_token: str) -> dict[str, Any]:
    return {
        **_management_response(card),
        "public_url": f"{settings.frontend_base_url}/emergency/card/{raw_token}",
    }


def generate_emergency_card(
    db: Session,
    user: User,
    payload: EmergencyCardUpdate,
) -> dict[str, Any]:
    patient = _owned_patient(db, user)
    shared_fields = payload.shared_fields.model_dump()
    if not any(shared_fields.values()):
        raise HTTPException(
            status_code=422,
            detail="Select at least one field before generating an emergency card.",
        )
    card = _get_card(db, patient.id)
    if card is not None and card.status == "active":
        raise HTTPException(
            status_code=409,
            detail="An active emergency card already exists. Regenerate its QR instead.",
        )

    is_new = card is None
    if card is None:
        card = EmergencyCard(patient_id=patient.id)
        db.add(card)
        db.flush()

    card.shared_fields = shared_fields
    card.important_notes = payload.important_notes
    raw_token = _new_token()
    card.token_hash = hash_emergency_token(raw_token)
    card.status = "active"
    card.updated_at = datetime.utcnow()
    if is_new:
        _audit(
            db,
            user_id=user.id,
            patient_id=patient.id,
            card_id=card.id,
            action="CREATED",
            shared_fields=shared_fields,
        )
    _audit(
        db,
        user_id=user.id,
        patient_id=patient.id,
        card_id=card.id,
        action="QR_GENERATED",
        shared_fields=shared_fields,
    )
    db.commit()
    db.refresh(card)
    return _generated_response(card, raw_token)


def regenerate_emergency_card(db: Session, user: User) -> dict[str, Any]:
    patient = _owned_patient(db, user)
    card = _get_card(db, patient.id)
    if card is None:
        raise HTTPException(status_code=404, detail="Emergency card not found.")

    raw_token = _new_token()
    card.token_hash = hash_emergency_token(raw_token)
    card.status = "active"
    card.updated_at = datetime.utcnow()
    _audit(
        db,
        user_id=user.id,
        patient_id=patient.id,
        card_id=card.id,
        action="QR_REGENERATED",
        shared_fields=card.shared_fields,
    )
    db.commit()
    db.refresh(card)
    return _generated_response(card, raw_token)


def change_emergency_card_status(
    db: Session,
    user: User,
    new_status: str,
) -> dict[str, Any]:
    patient = _owned_patient(db, user)
    card = _get_card(db, patient.id)
    if card is None:
        raise HTTPException(status_code=404, detail="Emergency card not found.")
    if card.status != new_status:
        card.status = new_status
        card.updated_at = datetime.utcnow()
        _audit(
            db,
            user_id=user.id,
            patient_id=patient.id,
            card_id=card.id,
            action="REVOKED" if new_status == "revoked" else "DISABLED",
            shared_fields=card.shared_fields,
        )
        db.commit()
        db.refresh(card)
    return _management_response(card)


def _split_values(value: str | None) -> list[str]:
    if not value:
        return []
    return [part.strip() for part in re.split(r"[,;\n]", value) if part.strip()]


def _current_medications(db: Session, patient_id: int) -> list[dict[str, str]]:
    today = date.today()
    rows = (
        db.query(Prescription, PrescriptionItem)
        .join(PrescriptionItem, PrescriptionItem.prescription_id == Prescription.id)
        .filter(Prescription.patient_id == patient_id)
        .all()
    )
    return [
        {
            "name": item.medicine_name,
            "dosage": item.dosage,
            "frequency": item.frequency,
        }
        for prescription, item in rows
        if prescription.prescription_date + timedelta(days=item.duration_days) >= today
    ]


def read_public_emergency_card(
    db: Session,
    token: str,
) -> dict[str, Any]:
    if not TOKEN_PATTERN.fullmatch(token):
        raise HTTPException(status_code=404, detail="Emergency card not found.")
    token_hash = hash_emergency_token(token)
    card = db.query(EmergencyCard).filter(EmergencyCard.token_hash == token_hash).first()
    if card is None:
        raise HTTPException(status_code=404, detail="Emergency card not found.")
    if card.status != "active":
        error_code = "CARD_REVOKED" if card.status == "revoked" else "CARD_DISABLED"
        raise HTTPException(status_code=410, detail=error_code)

    patient = card.patient
    fields = card.shared_fields or {}
    public_fields: dict[str, Any] = {}
    if fields.get("display_name"):
        public_fields["display_name"] = f"{patient.first_name} {patient.last_name}".strip()
    if fields.get("blood_group"):
        public_fields["blood_group"] = patient.blood_group
    if fields.get("allergies"):
        public_fields["allergies"] = _split_values(patient.allergies)
    if fields.get("current_medications"):
        public_fields["current_medications"] = _current_medications(db, patient.id)
    if fields.get("major_conditions"):
        public_fields["major_conditions"] = _split_values(patient.chronic_conditions)
    if fields.get("emergency_contact"):
        contact = {}
        if patient.emergency_contact_name:
            contact["name"] = patient.emergency_contact_name
        if patient.emergency_contact_phone:
            contact["phone"] = patient.emergency_contact_phone
        public_fields["emergency_contact"] = contact
    if fields.get("important_notes"):
        public_fields["important_notes"] = card.important_notes or ""

    _audit(
        db,
        user_id=None,
        patient_id=patient.id,
        card_id=card.id,
        action="PUBLIC_ACCESS",
        shared_fields=fields,
    )
    db.commit()
    return {
        "fields": public_fields,
        "last_updated": card.updated_at,
    }
