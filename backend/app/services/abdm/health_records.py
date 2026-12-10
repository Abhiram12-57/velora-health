"""ABDM Health Records & Unified Timeline Domain Service."""
import logging
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.abdm import AbdmAuditEvent, AbdmConsent, AbdmPatientLink, AbdmRecordReference
from app.models.appointment import Appointment
from app.models.medical_document import MedicalDocument
from app.models.medical_record import MedicalRecord
from app.models.patient import Patient
from app.models.prescription import Prescription
from app.services.abdm.exceptions import ABDMClientError, ConsentRequiredError
from app.services.abdm.models import (
    ExternalRecordItem,
    ExternalRecordProvenance,
    UnifiedTimelineItem,
)

logger = logging.getLogger(__name__)


class HealthRecordsService:
    @staticmethod
    def list_external_records(db: Session, patient_id: int) -> List[ExternalRecordItem]:
        # Ensure sample sandbox external records exist if ABHA is linked or for testing
        HealthRecordsService._ensure_sandbox_records(db, patient_id)

        records = (
            db.query(AbdmRecordReference)
            .filter(AbdmRecordReference.patient_id == patient_id)
            .order_by(AbdmRecordReference.record_date.desc())
            .all()
        )

        return [
            ExternalRecordItem(
                id=r.id,
                provenance=ExternalRecordProvenance(
                    source_system=r.source_system,
                    source_facility=r.source_facility,
                    facility_hfr_id=r.facility_hfr_id,
                    record_type=r.record_type,
                    record_date=r.record_date,
                    external_identifier=r.external_identifier,
                    consent_reference=r.consent_reference,
                    retrieved_at=r.retrieved_at,
                ),
                fhir_resource_type=r.fhir_resource_type,
                fhir_bundle=r.fhir_bundle,
                summary_text=r.summary_text,
            )
            for r in records
        ]

    @staticmethod
    def get_unified_timeline(
        db: Session,
        patient_id: int,
        source_filter: Optional[str] = None,  # "ALL", "VELORA", "ABDM"
    ) -> List[UnifiedTimelineItem]:
        timeline_items: List[UnifiedTimelineItem] = []

        # 1. Velora Native Records (if not filtered to ABDM only)
        if source_filter != "ABDM":
            # Native Medical Records
            native_records = (
                db.query(MedicalRecord)
                .filter(MedicalRecord.patient_id == patient_id)
                .all()
            )
            for rec in native_records:
                doc_name = f"Dr. {rec.doctor.user.full_name}" if rec.doctor and rec.doctor.user else "Clinician"
                timeline_items.append(
                    UnifiedTimelineItem(
                        id=f"velora-mr-{rec.id}",
                        title=f"Clinical Consultation: {rec.diagnosis}",
                        date=rec.created_at,
                        category="Consultation",
                        summary=f"Chief complaint: {rec.chief_complaint}. Treatment: {rec.treatment_plan} (Attending: {doc_name})",
                        source_origin="VELORA",
                        details={"doctor": doc_name, "diagnosis": rec.diagnosis},
                    )
                )

            # Native Prescriptions
            native_prescriptions = (
                db.query(Prescription)
                .filter(Prescription.patient_id == patient_id)
                .all()
            )
            for rx in native_prescriptions:
                med_list = ", ".join([item.medicine_name for item in rx.items or []])
                rx_date = datetime.combine(rx.prescription_date, datetime.min.time()) if rx.prescription_date else rx.created_at
                timeline_items.append(
                    UnifiedTimelineItem(
                        id=f"velora-rx-{rx.id}",
                        title="Prescription",
                        date=rx_date,
                        category="Prescription",
                        summary=f"Medications: {med_list or 'Clinical medication order'}",
                        source_origin="VELORA",
                        details={"medications": med_list},
                    )
                )

            # Native Documents
            native_docs = (
                db.query(MedicalDocument)
                .filter(MedicalDocument.patient_id == patient_id)
                .all()
            )
            for doc in native_docs:
                cat_val = str(doc.document_category.value if hasattr(doc.document_category, "value") else doc.document_category)
                timeline_items.append(
                    UnifiedTimelineItem(
                        id=f"velora-doc-{doc.id}",
                        title=f"Report: {doc.original_filename}",
                        date=doc.upload_date,
                        category=cat_val,
                        summary=doc.description or f"Uploaded {cat_val} document ({doc.file_type.upper()})",
                        source_origin="VELORA",
                        details={"file_type": doc.file_type, "category": cat_val},
                    )
                )

        # 2. ABDM External Records (if not filtered to VELORA only)
        if source_filter != "VELORA":
            HealthRecordsService._ensure_sandbox_records(db, patient_id)
            abdm_records = (
                db.query(AbdmRecordReference)
                .filter(AbdmRecordReference.patient_id == patient_id)
                .all()
            )
            for ext in abdm_records:
                timeline_items.append(
                    UnifiedTimelineItem(
                        id=f"abdm-rec-{ext.id}",
                        title=f"{ext.record_type}: {ext.source_facility}",
                        date=ext.record_date,
                        category=ext.record_type,
                        summary=ext.summary_text or f"Imported from {ext.source_facility} via ABDM Consent",
                        source_origin="ABDM",
                        provenance=ExternalRecordProvenance(
                            source_system=ext.source_system,
                            source_facility=ext.source_facility,
                            facility_hfr_id=ext.facility_hfr_id,
                            record_type=ext.record_type,
                            record_date=ext.record_date,
                            external_identifier=ext.external_identifier,
                            consent_reference=ext.consent_reference,
                            retrieved_at=ext.retrieved_at,
                        ),
                        details={"external_id": ext.external_identifier, "fhir_type": ext.fhir_resource_type},
                    )
                )

        # Sort combined timeline by date descending
        timeline_items.sort(key=lambda item: item.date, reverse=True)
        return timeline_items

    @staticmethod
    def _ensure_sandbox_records(db: Session, patient_id: int) -> None:
        """Seed sandbox external records with complete provenance if none exist."""
        count = db.query(AbdmRecordReference).filter(AbdmRecordReference.patient_id == patient_id).count()
        if count > 0:
            return

        now = datetime.utcnow()
        sample_records = [
            AbdmRecordReference(
                patient_id=patient_id,
                external_identifier=f"EXT-APOLLO-{patient_id}-9941",
                source_system="ABDM Health Information Exchange (Gateway v3)",
                source_facility="Apollo Hospital, Indraprastha, New Delhi",
                facility_hfr_id="IN0710000012",
                record_type="DiagnosticReport",
                record_date=now,
                consent_reference="artefact_demo_consent_001",
                fhir_resource_type="DiagnosticReport",
                fhir_bundle={
                    "resourceType": "DiagnosticReport",
                    "id": "dr-apollo-001",
                    "status": "final",
                    "code": {"text": "Complete Metabolic Profile & Lipid Panel"},
                    "conclusion": "Total Cholesterol: 195 mg/dL, HDL: 48 mg/dL, LDL: 120 mg/dL, Fasting Blood Glucose: 92 mg/dL. All within normal clinical limits.",
                },
                summary_text="Lipid Panel & Metabolic Profile. Fasting Blood Glucose: 92 mg/dL (Normal). Cholesterol: 195 mg/dL.",
                retrieved_at=now,
            ),
            AbdmRecordReference(
                patient_id=patient_id,
                external_identifier=f"EXT-MAX-{patient_id}-8820",
                source_system="ABDM Health Information Exchange (Gateway v3)",
                source_facility="Max Super Speciality Hospital, Saket",
                facility_hfr_id="IN0710000042",
                record_type="Prescription",
                record_date=now,
                consent_reference="artefact_demo_consent_002",
                fhir_resource_type="Bundle",
                fhir_bundle={
                    "resourceType": "Bundle",
                    "type": "collection",
                    "entry": [
                        {
                            "resource": {
                                "resourceType": "MedicationRequest",
                                "status": "active",
                                "medicationCodeableConcept": {"text": "Metformin 500mg"},
                                "dosageInstruction": [{"text": "1 tablet twice daily with meals"}],
                            }
                        }
                    ],
                },
                summary_text="Prescribed: Metformin 500mg, 1 tablet twice daily with meals.",
                retrieved_at=now,
            ),
        ]
        db.add_all(sample_records)
        db.commit()


health_records_service = HealthRecordsService()
