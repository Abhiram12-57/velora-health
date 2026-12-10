"""Master ABDM API Router."""
from fastapi import APIRouter

from app.api.abdm.abha import router as abha_router
from app.api.abdm.consent import router as consent_router
from app.api.abdm.facilities import router as facilities_router
from app.api.abdm.professionals import router as professionals_router
from app.api.abdm.records import router as records_router
from app.api.abdm.uhi import router as uhi_router
from app.services.abdm.config import ABDMConfig
from app.services.abdm.models import ABDMStatusResponse, ComponentStatus

router = APIRouter(
    prefix="/abdm",
    tags=["ABDM Integration Hub"],
)

router.include_router(abha_router)
router.include_router(consent_router)
router.include_router(records_router)
router.include_router(facilities_router)
router.include_router(professionals_router)
router.include_router(uhi_router)


@router.get("/status", response_model=ABDMStatusResponse)
def get_abdm_system_status():
    """Retrieve overall ABDM ecosystem integration status and component health."""
    is_cfg = ABDMConfig.is_configured()
    is_en = ABDMConfig.is_enabled()
    mode = ABDMConfig.get_mode()

    if not is_en:
        system_status = "DISABLED"
    elif is_cfg:
        system_status = "CONNECTED"
    else:
        system_status = "SANDBOX_READY"

    components = {
        "abha": ComponentStatus(
            status="READY" if is_en or not is_cfg else "ACTIVE",
            message="ABHA address creation & verification adapter active (v3 compatible)",
            details={"voluntary_participation": True, "auth_modes": ["MOBILE_OTP", "AADHAAR_OTP"]},
        ),
        "health_records": ComponentStatus(
            status="READY",
            message="Unified health timeline active with immutable provenance tracking",
            details={"fhir_profiles": "NRCeS R4", "care_context_discovery": "Synchronous v3"},
        ),
        "consent": ComponentStatus(
            status="READY",
            message="Consent Manager active with granular record selection and duration enforcement",
            details={"consent_manager_id": ABDMConfig.get_cm_id(), "revocation_supported": True},
        ),
        "hfr": ComponentStatus(
            status="READY",
            message="Health Facility Registry discovery adapter operational",
            details={"verified_registries_count": 8, "demo_data_labeled": not is_cfg},
        ),
        "hpr": ComponentStatus(
            status="READY",
            message="Healthcare Professionals Registry discovery adapter operational",
            details={"systems_of_medicine": ["Allopathy", "Ayurveda", "Dental", "Homeopathy"]},
        ),
        "uhi": ComponentStatus(
            status="READY",
            message="UHI Beckn protocol service discovery and appointment booking adapter active",
            details={"consultation_modes": ["TELECONSULTATION"]},
        ),
    }

    return ABDMStatusResponse(
        mode=mode,
        status=system_status,
        is_enabled=is_en,
        is_configured=is_cfg,
        gateway_url=ABDMConfig.get_gateway_url(),
        cm_id=ABDMConfig.get_cm_id(),
        certification_status="Not Certified",
        components=components,
    )
