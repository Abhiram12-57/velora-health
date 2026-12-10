from fastapi import APIRouter, Depends, Request
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.auth.dependencies import require_patient_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.emergency_card import (
    EmergencyCardGeneratedResponse,
    EmergencyCardManagementResponse,
    EmergencyCardUpdate,
    PublicEmergencyCardRequest,
)
from app.services.emergency_card_service import (
    change_emergency_card_status,
    generate_emergency_card,
    get_emergency_card,
    read_public_emergency_card,
    regenerate_emergency_card,
    update_emergency_card,
)

router = APIRouter(prefix="/emergency-cards", tags=["Emergency Cards"])


@router.get("/me", response_model=EmergencyCardManagementResponse)
def read_my_emergency_card(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return get_emergency_card(db, current_user)


@router.put("/me", response_model=EmergencyCardManagementResponse)
def update_my_emergency_card(
    payload: EmergencyCardUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return update_emergency_card(db, current_user, payload)


@router.post("/me/generate", response_model=EmergencyCardGeneratedResponse)
def generate_my_emergency_card(
    payload: EmergencyCardUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return generate_emergency_card(db, current_user, payload)


@router.post("/me/regenerate", response_model=EmergencyCardGeneratedResponse)
def regenerate_my_emergency_card(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return regenerate_emergency_card(db, current_user)


@router.post("/me/disable", response_model=EmergencyCardManagementResponse)
def disable_my_emergency_card(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return change_emergency_card_status(db, current_user, "disabled")


@router.post("/me/revoke", response_model=EmergencyCardManagementResponse)
def revoke_my_emergency_card(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_patient_user),
):
    return change_emergency_card_status(db, current_user, "revoked")


@router.post("/public")
def read_public_card(
    payload: PublicEmergencyCardRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    data = read_public_emergency_card(db, payload.token)
    return JSONResponse(
        content=jsonable_encoder(data),
        headers={
            "Cache-Control": "private, no-store",
            "X-Robots-Tag": "noindex, nofollow",
        },
    )
