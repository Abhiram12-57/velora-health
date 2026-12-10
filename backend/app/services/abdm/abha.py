"""ABHA (Ayushman Bharat Health Account) Domain Service."""
import logging
import uuid
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session

from app.models.abdm import AbdmAuditEvent, AbdmPatientLink
from app.models.patient import Patient
from app.services.abdm.client import abdm_client
from app.services.abdm.config import ABDMConfig
from app.services.abdm.exceptions import ABDMClientError, ABDMNotConfiguredError
from app.services.abdm.models import (
    AbhaInitResponse,
    AbhaStatusResponse,
    AbhaVerifyResponse,
)

logger = logging.getLogger(__name__)


def _mask_abha_number(abha: str) -> str:
    cleaned = abha.replace("-", "").strip()
    if len(cleaned) == 14:
        return f"{cleaned[:2]}-XXXX-XXXX-{cleaned[-4:]}"
    if len(cleaned) > 4:
        return f"XXXX-XXXX-{cleaned[-4:]}"
    return abha


class AbhaService:
    @staticmethod
    def get_status(db: Session, patient_id: int) -> AbhaStatusResponse:
        link = (
            db.query(AbdmPatientLink)
            .filter(
                AbdmPatientLink.patient_id == patient_id,
                AbdmPatientLink.link_status == "ACTIVE",
            )
            .first()
        )

        if not link:
            return AbhaStatusResponse(
                is_connected=False,
                is_sandbox_ready=True,
            )

        return AbhaStatusResponse(
            is_connected=True,
            abha_number=_mask_abha_number(link.abha_number),
            abha_address=link.abha_address,
            link_status=link.link_status,
            last_synced_at=link.last_synced_at,
            consent_status=link.consent_status,
            is_sandbox_ready=True,
        )

    @staticmethod
    def initiate_link(
        db: Session,
        patient_id: int,
        auth_method: str,
        value: str,
    ) -> AbhaInitResponse:
        patient = db.query(Patient).filter(Patient.id == patient_id).first()
        if not patient:
            raise ABDMClientError("Patient record not found", status_code=404)

        if ABDMConfig.is_configured():
            # When official credentials exist, invoke official gateway v3 enrollment/auth init
            payload = {
                "authMode": auth_method,
                "authId": value,
                "purpose": "KYC_AND_LINK",
            }
            res = abdm_client.request("POST", "/v3/enrollment/request/otp", json_data=payload)
            txn_id = res.get("transactionId", str(uuid.uuid4()))
            msg = res.get("message", "OTP dispatched via official ABDM Gateway")
            is_demo = False
        else:
            # Sandbox-ready simulated onboarding
            txn_id = f"sbx_txn_{uuid.uuid4().hex[:12]}"
            msg = f"Sandbox OTP generated for testing. Use '123456' to verify {auth_method} on {value[-4:] if len(value)>=4 else value}."
            is_demo = True

        # Audit event
        audit = AbdmAuditEvent(
            event_type="ABHA_LINK_INIT",
            patient_id=patient_id,
            action=f"Initiated ABHA verification via {auth_method}",
            resource_type="ABHA",
            resource_id=txn_id,
            status="SUCCESS",
            details={"auth_method": auth_method, "is_demo": is_demo},
        )
        db.add(audit)
        db.commit()

        return AbhaInitResponse(
            transaction_id=txn_id,
            auth_method=auth_method,
            message=msg,
            is_demo_mode=is_demo,
        )

    @staticmethod
    def verify_and_link(
        db: Session,
        patient_id: int,
        transaction_id: str,
        otp: str,
        preferred_address: Optional[str] = None,
    ) -> AbhaVerifyResponse:
        patient = db.query(Patient).filter(Patient.id == patient_id).first()
        if not patient:
            raise ABDMClientError("Patient record not found", status_code=404)

        if ABDMConfig.is_configured():
            payload = {
                "transactionId": transaction_id,
                "otp": otp,
            }
            res = abdm_client.request("POST", "/v3/enrollment/verify/otp", json_data=payload)
            abha_num = res.get("ABHAProfile", {}).get("ABHANumber", "91-1234-5678-9012")
            abha_addr = res.get("ABHAProfile", {}).get("phrAddress", preferred_address or f"patient{patient_id}@abdm")
            is_demo = False
        else:
            if otp not in ("123456", "000000"):
                raise ABDMClientError("Invalid OTP. For Sandbox testing, use '123456'.", status_code=400)

            clean_phone = patient.phone.replace("+", "").replace("-", "").strip()
            suffix = clean_phone[-4:] if len(clean_phone) >= 4 else str(patient_id).zfill(4)
            abha_num = f"91-4402-8819-{suffix}"
            base_handle = f"{patient.first_name.lower()}{patient.id}"
            abha_addr = f"{preferred_address.strip()}@sbx" if preferred_address else f"{base_handle}@sbx"
            is_demo = True

        # Check existing link
        existing = db.query(AbdmPatientLink).filter(AbdmPatientLink.patient_id == patient_id).first()
        now = datetime.utcnow()
        if existing:
            existing.abha_number = abha_num
            existing.abha_address = abha_addr
            existing.link_status = "ACTIVE"
            existing.last_synced_at = now
            existing.consent_status = "ACTIVE"
        else:
            new_link = AbdmPatientLink(
                patient_id=patient_id,
                abha_number=abha_num,
                abha_address=abha_addr,
                link_status="ACTIVE",
                auth_method="MOBILE_OTP" if is_demo else "OFFICIAL_GATEWAY",
                linked_at=now,
                last_synced_at=now,
                consent_status="ACTIVE",
                profile_data={"is_demo": is_demo, "verified_at": now.isoformat()},
            )
            db.add(new_link)

        audit = AbdmAuditEvent(
            event_type="ABHA_LINK_VERIFIED",
            patient_id=patient_id,
            action=f"Linked ABHA {abha_addr} to Patient {patient_id}",
            resource_type="ABHA",
            resource_id=abha_addr,
            status="SUCCESS",
            details={"is_demo": is_demo, "abha_number": _mask_abha_number(abha_num)},
        )
        db.add(audit)
        db.commit()

        return AbhaVerifyResponse(
            success=True,
            message="ABHA connected successfully to your Velora Health profile.",
            abha_number=_mask_abha_number(abha_num),
            abha_address=abha_addr,
            is_demo_mode=is_demo,
        )

    @staticmethod
    def unlink(db: Session, patient_id: int) -> bool:
        link = db.query(AbdmPatientLink).filter(AbdmPatientLink.patient_id == patient_id).first()
        if not link:
            return True

        link.link_status = "UNLINKED"
        link.consent_status = "REVOKED"
        link.last_synced_at = datetime.utcnow()

        audit = AbdmAuditEvent(
            event_type="ABHA_UNLINKED",
            patient_id=patient_id,
            action=f"Unlinked ABHA {link.abha_address} from Patient {patient_id}",
            resource_type="ABHA",
            resource_id=link.abha_address,
            status="SUCCESS",
        )
        db.add(audit)
        db.commit()
        return True


abha_service = AbhaService()
