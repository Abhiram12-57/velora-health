"""ABDM Health Facility Registry (HFR) Discovery Abstraction."""
import logging
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.abdm import AbdmFacilityReference
from app.services.abdm.client import abdm_client
from app.services.abdm.config import ABDMConfig
from app.services.abdm.models import HFRFacilityItem

logger = logging.getLogger(__name__)

SANDBOX_FACILITY_FIXTURES = [
    {
        "hfr_id": "IN0710000001",
        "facility_name": "All India Institute of Medical Sciences (AIIMS)",
        "facility_type": "Hospital",
        "state": "Delhi",
        "district": "New Delhi",
        "address": "Sri Aurobindo Marg, Ansari Nagar, New Delhi - 110029",
        "contact_number": "+91-11-26588500",
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hfr_id": "IN0710000012",
        "facility_name": "Apollo Hospital (Indraprastha)",
        "facility_type": "Hospital",
        "state": "Delhi",
        "district": "South Delhi",
        "address": "Delhi Mathura Road, Sarita Vihar, New Delhi - 110076",
        "contact_number": "+91-11-26925858",
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hfr_id": "IN0710000042",
        "facility_name": "Max Super Speciality Hospital",
        "facility_type": "Hospital",
        "state": "Delhi",
        "district": "South Delhi",
        "address": "1, 2, Press Enclave Marg, Saket, New Delhi - 110017",
        "contact_number": "+91-11-26515050",
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hfr_id": "IN2710000088",
        "facility_name": "Tata Memorial Hospital",
        "facility_type": "Hospital",
        "state": "Maharashtra",
        "district": "Mumbai",
        "address": "Dr. E Borges Road, Parel, Mumbai - 400012",
        "contact_number": "+91-22-24177000",
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hfr_id": "IN2910000105",
        "facility_name": "Narayana Health City",
        "facility_type": "Hospital",
        "state": "Karnataka",
        "district": "Bengaluru Urban",
        "address": "258/A, Bommasandra Industrial Area, Anekal Taluk, Bengaluru - 560099",
        "contact_number": "+91-80-71222222",
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hfr_id": "IN0720000050",
        "facility_name": "Dr. Lal PathLabs Central Reference Lab",
        "facility_type": "Laboratory",
        "state": "Delhi",
        "district": "North Delhi",
        "address": "National Reference Lab, Sector 18, Rohini, New Delhi - 110085",
        "contact_number": "+91-11-39885050",
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hfr_id": "IN0730000065",
        "facility_name": "Mahajan Imaging & Diagnostic Centre",
        "facility_type": "Imaging Centre",
        "state": "Delhi",
        "district": "South Delhi",
        "address": "Hauz Khas Enclave, New Delhi - 110016",
        "contact_number": "+91-11-43120000",
        "is_verified": True,
        "is_demo_data": True,
    },
    {
        "hfr_id": "IN2940000072",
        "facility_name": "Apollo Pharmacy Hub",
        "facility_type": "Pharmacy",
        "state": "Karnataka",
        "district": "Bengaluru Urban",
        "address": "Indiranagar 100ft Road, Bengaluru - 560038",
        "contact_number": "+91-80-25210099",
        "is_verified": True,
        "is_demo_data": True,
    },
]


class HFRService:
    @staticmethod
    def search_facilities(
        db: Session,
        query: Optional[str] = None,
        facility_type: Optional[str] = None,
        state: Optional[str] = None,
        district: Optional[str] = None,
    ) -> List[HFRFacilityItem]:
        # 1. If live ABDM credentials are provided, call official HFR registry
        if ABDMConfig.is_configured():
            try:
                params = {}
                if query:
                    params["name"] = query
                if facility_type:
                    params["type"] = facility_type
                if state:
                    params["state"] = state
                res = abdm_client.request(
                    "GET",
                    "/v1/facilities/search",
                    params=params,
                    base_url=ABDMConfig.get_hfr_base_url(),
                )
                facilities_raw = res.get("facilities", [])
                return [
                    HFRFacilityItem(
                        hfr_id=f.get("facilityId", "HFR-UNKNOWN"),
                        facility_name=f.get("facilityName", "Facility"),
                        facility_type=f.get("facilityType", "Hospital"),
                        state=f.get("stateName", ""),
                        district=f.get("districtName", ""),
                        address=f.get("address", ""),
                        contact_number=f.get("contactNumber"),
                        is_verified=True,
                        is_demo_data=False,
                    )
                    for f in facilities_raw
                ]
            except Exception as exc:
                logger.warning("official_hfr_search_failed_falling_back_to_fixtures", extra={"error": str(exc)})

        # 2. Return fixtures clearly flagged with is_demo_data=True
        results = []
        q_clean = (query or "").lower().strip()
        type_clean = (facility_type or "").lower().strip()
        state_clean = (state or "").lower().strip()
        dist_clean = (district or "").lower().strip()

        for fixture in SANDBOX_FACILITY_FIXTURES:
            if q_clean and (
                q_clean not in fixture["facility_name"].lower()
                and q_clean not in fixture["hfr_id"].lower()
                and q_clean not in (fixture["address"] or "").lower()
            ):
                continue
            if type_clean and type_clean != "all" and type_clean != fixture["facility_type"].lower():
                continue
            if state_clean and state_clean != fixture["state"].lower():
                continue
            if dist_clean and dist_clean not in fixture["district"].lower():
                continue

            results.append(HFRFacilityItem(**fixture))

        return results


hfr_service = HFRService()
