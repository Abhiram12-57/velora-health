"""Pydantic schemas for ABDM integration layer."""
from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


# -------------------------------------------------------------
# Overall ABDM System Status
# -------------------------------------------------------------
class ComponentStatus(BaseModel):
    status: str
    message: str
    details: Optional[Dict[str, Any]] = None


class ABDMStatusResponse(BaseModel):
    mode: str = Field(..., description="sandbox, production, or disabled")
    status: str = Field(..., description="Active operational status")
    is_enabled: bool
    is_configured: bool
    gateway_url: str
    cm_id: str
    certification_status: str = "Not Certified"
    components: Dict[str, ComponentStatus]
    milestones: Dict[str, str] = Field(
        default_factory=lambda: {
            "M1_Identity": "Implemented (ABHA v3 Specification Ready)",
            "M2_HIP": "Architecturally Ready (Synchronous Discovery & Care Contexts)",
            "M3_HIU": "Architecturally Ready (Consent-driven Health Information Exchange)",
        }
    )


# -------------------------------------------------------------
# ABHA Schemas
# -------------------------------------------------------------
class AbhaStatusResponse(BaseModel):
    is_connected: bool
    abha_number: Optional[str] = None
    abha_address: Optional[str] = None
    link_status: Optional[str] = None
    last_synced_at: Optional[datetime] = None
    consent_status: Optional[str] = None
    is_sandbox_ready: bool = True
    voluntary_notice: str = (
        "ABHA creation and linking with Velora Health is strictly voluntary under Ayushman Bharat Digital Mission guidelines."
    )


class AbhaInitRequest(BaseModel):
    auth_method: str = Field("MOBILE_OTP", description="MOBILE_OTP or AADHAAR_OTP")
    value: str = Field(..., description="Mobile number, Aadhaar number, or existing ABHA ID")


class AbhaInitResponse(BaseModel):
    transaction_id: str
    auth_method: str
    message: str
    is_demo_mode: bool = False


class AbhaVerifyRequest(BaseModel):
    transaction_id: str
    otp: str
    abha_address_preference: Optional[str] = None


class AbhaVerifyResponse(BaseModel):
    success: bool
    message: str
    abha_number: str
    abha_address: str
    is_demo_mode: bool = False


# -------------------------------------------------------------
# Consent Management Schemas
# -------------------------------------------------------------
class ConsentRequestItem(BaseModel):
    id: int
    consent_request_id: str
    consent_artefact_id: Optional[str] = None
    requester_type: str
    requester_name: str
    requester_id: str
    facility_name: str
    purpose: str
    purpose_text: str
    categories: List[str]
    status: str
    duration_type: str
    valid_from: datetime
    valid_to: datetime
    granted_at: Optional[datetime] = None
    denied_at: Optional[datetime] = None
    revoked_at: Optional[datetime] = None
    created_at: datetime


class ConsentGrantRequest(BaseModel):
    selected_categories: List[str] = Field(
        ...,
        description="Granular categories patient consents to share (e.g. Prescription, DiagnosticReport, OPConsultation)",
    )
    duration: str = Field(
        "48_HOURS",
        description="24_HOURS, 48_HOURS, 7_DAYS, or CUSTOM",
    )
    custom_valid_to: Optional[datetime] = None


class ConsentDenyRequest(BaseModel):
    reason: Optional[str] = Field(None, description="Optional patient stated reason for denying consent")


# -------------------------------------------------------------
# Health Facility Registry (HFR)
# -------------------------------------------------------------
class HFRFacilityItem(BaseModel):
    hfr_id: str
    facility_name: str
    facility_type: str
    state: str
    district: str
    address: Optional[str] = None
    contact_number: Optional[str] = None
    is_verified: bool = True
    is_demo_data: bool = False


# -------------------------------------------------------------
# Healthcare Professionals Registry (HPR)
# -------------------------------------------------------------
class HPRProfessionalItem(BaseModel):
    hpr_id: str
    name: str
    registration_number: str
    system_of_medicine: str
    qualifications: Optional[str] = None
    facility_hfr_id: Optional[str] = None
    is_verified: bool = True
    is_demo_data: bool = False


# -------------------------------------------------------------
# Records & Unified Timeline
# -------------------------------------------------------------
class ExternalRecordProvenance(BaseModel):
    source_system: str
    source_facility: str
    facility_hfr_id: Optional[str] = None
    record_type: str
    record_date: datetime
    external_identifier: str
    consent_reference: Optional[str] = None
    retrieved_at: datetime


class ExternalRecordItem(BaseModel):
    id: int
    provenance: ExternalRecordProvenance
    fhir_resource_type: str
    fhir_bundle: Dict[str, Any]
    summary_text: Optional[str] = None


class UnifiedTimelineItem(BaseModel):
    id: str
    title: str
    date: datetime
    category: str
    summary: str
    source_origin: str = Field(..., description="'VELORA' or 'ABDM'")
    provenance: Optional[ExternalRecordProvenance] = None
    details: Optional[Dict[str, Any]] = None


# -------------------------------------------------------------
# UHI Schemas
# -------------------------------------------------------------
class UHIServiceItem(BaseModel):
    service_id: str
    service_name: str
    provider_name: str
    facility_hfr_id: str
    category: str
    consultation_mode: str = "TELECONSULTATION"
    estimated_fee: float = 0.0


class UHIAppointmentSearchRequest(BaseModel):
    specialty: Optional[str] = None
    facility_type: Optional[str] = None
    date: Optional[str] = None


class UHIAppointmentBookRequest(BaseModel):
    service_id: str
    slot_id: str
    patient_abha_address: str
    reason: str
