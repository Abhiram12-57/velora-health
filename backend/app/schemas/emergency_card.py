from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class EmergencyCardFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    display_name: bool = False
    blood_group: bool = False
    allergies: bool = False
    current_medications: bool = False
    major_conditions: bool = False
    emergency_contact: bool = False
    important_notes: bool = False


class EmergencyCardUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    shared_fields: EmergencyCardFields
    important_notes: Optional[str] = Field(default=None, max_length=2000)


class EmergencyCardManagementResponse(BaseModel):
    has_card: bool
    status: Literal["disabled", "active", "revoked"]
    shared_fields: EmergencyCardFields
    important_notes: Optional[str] = None
    updated_at: Optional[datetime] = None


class EmergencyCardGeneratedResponse(EmergencyCardManagementResponse):
    public_url: str


class PublicEmergencyCardRequest(BaseModel):
    token: str = Field(min_length=1, max_length=128)
