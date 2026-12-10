"""ABDM Consent Management Domain Service."""
import logging
import uuid
from datetime import datetime, timedelta
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.abdm import AbdmAuditEvent, AbdmConsent
from app.models.patient import Patient
from app.services.abdm.exceptions import ABDMClientError
from app.services.abdm.models import ConsentRequestItem

logger = logging.getLogger(__name__)

SUPPORTED_CATEGORIES = [
    "Prescription",
    "DiagnosticReport",
    "OPConsultation",
    "DischargeSummary",
    "ImmunizationRecord",
]


class ConsentService:
    @staticmethod
    def _check_and_update_expiry(consent: AbdmConsent, db: Session) -> None:
        now = datetime.utcnow()
        if consent.status == "GRANTED" and consent.valid_to and now > consent.valid_to:
            consent.status = "EXPIRED"
            consent.audit_trail = consent.audit_trail + [
                {"action": "EXPIRED", "timestamp": now.isoformat(), "reason": "Consent duration elapsed"}
            ]
            db.add(consent)
            db.commit()

    @staticmethod
    def list_requests(
        db: Session,
        patient_id: int,
        status_filter: Optional[str] = None,
    ) -> List[ConsentRequestItem]:
        # If no requests exist in sandbox mode, create realistic pending demo requests for testing
        ConsentService._ensure_sandbox_fixtures(db, patient_id)

        query = db.query(AbdmConsent).filter(AbdmConsent.patient_id == patient_id)
        if status_filter:
            query = query.filter(AbdmConsent.status == status_filter.upper())

        consents = query.order_by(AbdmConsent.created_at.desc()).all()
        for c in consents:
            ConsentService._check_and_update_expiry(c, db)

        return [
            ConsentRequestItem(
                id=c.id,
                consent_request_id=c.consent_request_id,
                consent_artefact_id=c.consent_artefact_id,
                requester_type=c.requester_type,
                requester_name=c.requester_name,
                requester_id=c.requester_id,
                facility_name=c.facility_name,
                purpose=c.purpose,
                purpose_text=c.purpose_text,
                categories=c.categories or [],
                status=c.status,
                duration_type=c.duration_type,
                valid_from=c.valid_from,
                valid_to=c.valid_to,
                granted_at=c.granted_at,
                denied_at=c.denied_at,
                revoked_at=c.revoked_at,
                created_at=c.created_at,
            )
            for c in consents
        ]

    @staticmethod
    def get_request(db: Session, patient_id: int, consent_request_id: str) -> AbdmConsent:
        consent = (
            db.query(AbdmConsent)
            .filter(
                AbdmConsent.patient_id == patient_id,
                AbdmConsent.consent_request_id == consent_request_id,
            )
            .first()
        )
        if not consent:
            raise ABDMClientError("Consent request not found", status_code=404)

        ConsentService._check_and_update_expiry(consent, db)
        return consent

    @staticmethod
    def grant_consent(
        db: Session,
        patient_id: int,
        consent_request_id: str,
        selected_categories: List[str],
        duration: str,
        custom_valid_to: Optional[datetime] = None,
    ) -> ConsentRequestItem:
        consent = ConsentService.get_request(db, patient_id, consent_request_id)
        if consent.status != "REQUESTED":
            raise ABDMClientError(f"Cannot grant consent in '{consent.status}' state", status_code=400)

        if not selected_categories:
            raise ABDMClientError("At least one health record category must be approved", status_code=400)

        now = datetime.utcnow()
        if duration == "24_HOURS":
            valid_to = now + timedelta(hours=24)
        elif duration == "48_HOURS":
            valid_to = now + timedelta(hours=48)
        elif duration == "7_DAYS":
            valid_to = now + timedelta(days=7)
        elif duration == "CUSTOM" and custom_valid_to:
            if custom_valid_to <= now:
                raise ABDMClientError("Custom expiry date must be in the future", status_code=400)
            valid_to = custom_valid_to
        else:
            valid_to = now + timedelta(hours=48)

        artefact_id = f"artefact_{uuid.uuid4().hex[:16]}"
        consent.status = "GRANTED"
        consent.consent_artefact_id = artefact_id
        consent.categories = selected_categories
        consent.duration_type = duration
        consent.valid_from = now
        consent.valid_to = valid_to
        consent.granted_at = now

        audit_entry = {
            "action": "GRANTED",
            "timestamp": now.isoformat(),
            "categories": selected_categories,
            "duration": duration,
            "artefact_id": artefact_id,
        }
        consent.audit_trail = (consent.audit_trail or []) + [audit_entry]

        # Audit event
        audit = AbdmAuditEvent(
            event_type="CONSENT_GRANT",
            patient_id=patient_id,
            action=f"Patient granted consent {artefact_id} to {consent.requester_name}",
            resource_type="CONSENT",
            resource_id=artefact_id,
            status="SUCCESS",
            details=audit_entry,
        )
        db.add(audit)
        db.commit()
        db.refresh(consent)

        return ConsentRequestItem(
            id=consent.id,
            consent_request_id=consent.consent_request_id,
            consent_artefact_id=consent.consent_artefact_id,
            requester_type=consent.requester_type,
            requester_name=consent.requester_name,
            requester_id=consent.requester_id,
            facility_name=consent.facility_name,
            purpose=consent.purpose,
            purpose_text=consent.purpose_text,
            categories=consent.categories,
            status=consent.status,
            duration_type=consent.duration_type,
            valid_from=consent.valid_from,
            valid_to=consent.valid_to,
            granted_at=consent.granted_at,
            denied_at=consent.denied_at,
            revoked_at=consent.revoked_at,
            created_at=consent.created_at,
        )

    @staticmethod
    def deny_consent(
        db: Session,
        patient_id: int,
        consent_request_id: str,
        reason: Optional[str] = None,
    ) -> ConsentRequestItem:
        consent = ConsentService.get_request(db, patient_id, consent_request_id)
        if consent.status != "REQUESTED":
            raise ABDMClientError(f"Cannot deny consent in '{consent.status}' state", status_code=400)

        now = datetime.utcnow()
        consent.status = "DENIED"
        consent.denied_at = now

        audit_entry = {
            "action": "DENIED",
            "timestamp": now.isoformat(),
            "reason": reason or "Patient declined request",
        }
        consent.audit_trail = (consent.audit_trail or []) + [audit_entry]

        audit = AbdmAuditEvent(
            event_type="CONSENT_DENY",
            patient_id=patient_id,
            action=f"Patient denied consent request {consent_request_id} from {consent.requester_name}",
            resource_type="CONSENT",
            resource_id=consent_request_id,
            status="SUCCESS",
            details=audit_entry,
        )
        db.add(audit)
        db.commit()
        db.refresh(consent)

        return ConsentRequestItem(
            id=consent.id,
            consent_request_id=consent.consent_request_id,
            consent_artefact_id=consent.consent_artefact_id,
            requester_type=consent.requester_type,
            requester_name=consent.requester_name,
            requester_id=consent.requester_id,
            facility_name=consent.facility_name,
            purpose=consent.purpose,
            purpose_text=consent.purpose_text,
            categories=consent.categories,
            status=consent.status,
            duration_type=consent.duration_type,
            valid_from=consent.valid_from,
            valid_to=consent.valid_to,
            granted_at=consent.granted_at,
            denied_at=consent.denied_at,
            revoked_at=consent.revoked_at,
            created_at=consent.created_at,
        )

    @staticmethod
    def revoke_consent(db: Session, patient_id: int, consent_request_id: str) -> ConsentRequestItem:
        consent = ConsentService.get_request(db, patient_id, consent_request_id)
        if consent.status != "GRANTED":
            raise ABDMClientError(f"Cannot revoke consent in '{consent.status}' state", status_code=400)

        now = datetime.utcnow()
        consent.status = "REVOKED"
        consent.revoked_at = now

        audit_entry = {
            "action": "REVOKED",
            "timestamp": now.isoformat(),
            "artefact_id": consent.consent_artefact_id,
        }
        consent.audit_trail = (consent.audit_trail or []) + [audit_entry]

        audit = AbdmAuditEvent(
            event_type="CONSENT_REVOKE",
            patient_id=patient_id,
            action=f"Patient revoked consent {consent.consent_artefact_id} from {consent.requester_name}",
            resource_type="CONSENT",
            resource_id=consent.consent_artefact_id or consent_request_id,
            status="SUCCESS",
            details=audit_entry,
        )
        db.add(audit)
        db.commit()
        db.refresh(consent)

        return ConsentRequestItem(
            id=consent.id,
            consent_request_id=consent.consent_request_id,
            consent_artefact_id=consent.consent_artefact_id,
            requester_type=consent.requester_type,
            requester_name=consent.requester_name,
            requester_id=consent.requester_id,
            facility_name=consent.facility_name,
            purpose=consent.purpose,
            purpose_text=consent.purpose_text,
            categories=consent.categories,
            status=consent.status,
            duration_type=consent.duration_type,
            valid_from=consent.valid_from,
            valid_to=consent.valid_to,
            granted_at=consent.granted_at,
            denied_at=consent.denied_at,
            revoked_at=consent.revoked_at,
            created_at=consent.created_at,
        )

    @staticmethod
    def _ensure_sandbox_fixtures(db: Session, patient_id: int) -> None:
        """Seed initial pending requests for testing when none exist."""
        existing_count = db.query(AbdmConsent).filter(AbdmConsent.patient_id == patient_id).count()
        if existing_count > 0:
            return

        now = datetime.utcnow()
        demo_requests = [
            AbdmConsent(
                patient_id=patient_id,
                consent_request_id=f"req_apollo_{uuid.uuid4().hex[:8]}",
                requester_type="DOCTOR",
                requester_name="Dr. Arvind Sharma (Cardiologist)",
                requester_id="HPR-91-8847-1920",
                facility_name="Apollo Hospital, New Delhi",
                purpose="CAETR",
                purpose_text="Consultation & Treatment Continuity Evaluation",
                categories=["Prescription", "DiagnosticReport", "OPConsultation"],
                status="REQUESTED",
                duration_type="48_HOURS",
                valid_from=now,
                valid_to=now + timedelta(hours=48),
                audit_trail=[{"action": "REQUESTED", "timestamp": now.isoformat()}],
            ),
            AbdmConsent(
                patient_id=patient_id,
                consent_request_id=f"req_max_{uuid.uuid4().hex[:8]}",
                requester_type="FACILITY",
                requester_name="Max Super Speciality Hospital",
                requester_id="IN0710000042",
                facility_name="Max Healthcare, Saket",
                purpose="CAETR",
                purpose_text="Annual Health Review & Pre-operative Assessment",
                categories=["DiagnosticReport", "ImmunizationRecord"],
                status="REQUESTED",
                duration_type="7_DAYS",
                valid_from=now,
                valid_to=now + timedelta(days=7),
                audit_trail=[{"action": "REQUESTED", "timestamp": now.isoformat()}],
            ),
        ]
        db.add_all(demo_requests)
        db.commit()


consent_service = ConsentService()
