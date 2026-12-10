"""ABDM Healthcare Professionals Registry (HPR) Discovery Abstraction."""
import logging
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.abdm import AbdmProfessionalReference
from app.services.abdm.client import abdm_client
from app.services.abdm.config import ABDMConfig
from app.services.abdm.models import HPRProfessionalItem

logger = logging.getLogger(__name__)

SANDBOX_DOCTOR_FIXTURES = [
    {
        "hpr_id": "HPR-91-1029-4481",
        "name": "Dr. Devi Prasad Shetty",
        "registration_number": "KMC-20188",
        "system_of_medicine": "Allopathy",
        "qualifications": "MBBS, MS, FRCS (Cardiothoracic Surgery)",
        "facility_hfr_id": "IN2910000105",
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hpr_id": "HPR-91-8847-1920",
        "name": "Dr. Arvind Sharma",
        "registration_number": "DMC-44910",
        "system_of_medicine": "Allopathy",
        "qualifications": "MBBS, MD (Medicine), DM (Cardiology)",
        "facility_hfr_id": "IN0710000012",
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hpr_id": "HPR-91-3391-7712",
        "name": "Dr. Sunita Mukherjee",
        "registration_number": "WBMC-55821",
        "system_of_medicine": "Allopathy",
        "qualifications": "MBBS, MD (Pediatrics), DCH",
        "facility_hfr_id": "IN0710000042",
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hpr_id": "HPR-91-7718-2041",
        "name": "Dr. Rajesh Vaidya",
        "registration_number": "CCIM-AY-1092",
        "system_of_medicine": "Ayurveda",
        "qualifications": "BAMS, MD (Ayurveda - Kayachikitsa)",
        "facility_hfr_id": None,
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hpr_id": "HPR-91-5510-9832",
        "name": "Dr. Priya Natarajan",
        "registration_number": "TNMC-88192",
        "system_of_medicine": "Allopathy",
        "qualifications": "MBBS, MS (Obstetrics & Gynaecology)",
        "facility_hfr_id": "IN0710000001",
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hpr_id": "HPR-91-6623-1190",
        "name": "Dr. Farooq Qureshi",
        "registration_number": "DDC-33019",
        "system_of_medicine": "Dental",
        "qualifications": "BDS, MDS (Oral & Maxillofacial Surgery)",
        "facility_hfr_id": None,
        "is_verified": True,
        "is_demo_data": True,
    },
]


class HPRService:
    @staticmethod
    def search_professionals(
        db: Session,
        query: Optional[str] = None,
        system_of_medicine: Optional[str] = None,
        registration_number: Optional[str] = None,
    ) -> List[HPRProfessionalItem]:
        # 1. Live ABDM Gateway call if configured
        if ABDMConfig.is_configured():
            try:
                params = {}
                if query:
                    params["name"] = query
                if system_of_medicine:
                    params["system"] = system_of_medicine
                if registration_number:
                    params["regNo"] = registration_number
                res = abdm_client.request(
                    "GET",
                    "/v1/professionals/search",
                    params=params,
                    base_url=ABDMConfig.get_hpr_base_url(),
                )
                docs_raw = res.get("professionals", [])
                return [
                    HPRProfessionalItem(
                        hpr_id=d.get("hprId", "HPR-UNKNOWN"),
                        name=d.get("name", "Doctor"),
                        registration_number=d.get("registrationNumber", ""),
                        system_of_medicine=d.get("systemOfMedicine", "Allopathy"),
                        qualifications=d.get("qualifications"),
                        facility_hfr_id=d.get("facilityId"),
                        is_verified=True,
                        is_demo_data=False,
                    )
                    for d in docs_raw
                ]
            except Exception as exc:
                logger.warning("official_hpr_search_failed_falling_back_to_fixtures", extra={"error": str(exc)})

        # 2. Return fixtures clearly marked with is_demo_data=True
        results = []
        q_clean = (query or "").lower().strip()
        sys_clean = (system_of_medicine or "").lower().strip()
        reg_clean = (registration_number or "").lower().strip()

        for fixture in SANDBOX_DOCTOR_FIXTURES:
            if q_clean and (
                q_clean not in fixture["name"].lower()
                and q_clean not in fixture["hpr_id"].lower()
                and q_clean not in (fixture["qualifications"] or "").lower()
            ):
                continue
            if sys_clean and sys_clean != "all" and sys_clean != fixture["system_of_medicine"].lower():
                continue
            if reg_clean and reg_clean not in fixture["registration_number"].lower():
                continue

            results.append(HPRProfessionalItem(**fixture))

        return results


hpr_service = HPRService()
