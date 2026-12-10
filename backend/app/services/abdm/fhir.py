"""Canonical FHIR (Fast Healthcare Interoperability Resources) Transformation Layer.
Compliant with India's National Resource Centre for EHR Standards (NRCeS) FHIR Profiles.
"""
from datetime import datetime
from typing import Any, Dict, List, Optional

from app.models.appointment import Appointment
from app.models.doctor import Doctor
from app.models.medical_document import MedicalDocument
from app.models.medical_record import MedicalRecord
from app.models.patient import Patient
from app.models.prescription import Prescription, PrescriptionItem


class FHIRConverter:
    """Transforms Velora Health clinical models into standardized NRCeS FHIR JSON representations."""

    @staticmethod
    def patient_to_fhir(patient: Patient, abha_number: Optional[str] = None, abha_address: Optional[str] = None) -> Dict[str, Any]:
        resource: Dict[str, Any] = {
            "resourceType": "Patient",
            "id": f"velora-patient-{patient.id}",
            "meta": {
                "versionId": "1",
                "lastUpdated": patient.updated_at.isoformat() if patient.updated_at else datetime.utcnow().isoformat(),
                "profile": ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/Patient"],
            },
            "identifier": [
                {
                    "system": "https://healthid.ndhm.gov.in",
                    "type": {"coding": [{"system": "http://terminology.hl7.org/CodeSystem/v2-0203", "code": "MR"}]},
                    "value": str(patient.id),
                }
            ],
            "name": [
                {
                    "use": "official",
                    "text": f"{patient.first_name} {patient.last_name}".strip(),
                    "family": patient.last_name,
                    "given": [patient.first_name],
                }
            ],
            "telecom": [
                {"system": "phone", "value": patient.phone, "use": "mobile"}
            ],
            "gender": (patient.gender or "unknown").lower(),
            "birthDate": patient.date_of_birth.isoformat() if patient.date_of_birth else None,
        }

        if patient.address:
            resource["address"] = [
                {
                    "line": [patient.address],
                    "city": patient.city,
                    "state": patient.state,
                    "postalCode": patient.postal_code,
                    "country": patient.country or "India",
                }
            ]

        if abha_number:
            resource["identifier"].append({
                "system": "https://healthid.ndhm.gov.in/abha-number",
                "value": abha_number,
            })
        if abha_address:
            resource["identifier"].append({
                "system": "https://healthid.ndhm.gov.in/abha-address",
                "value": abha_address,
            })

        return resource

    @staticmethod
    def doctor_to_fhir(doctor: Doctor) -> Dict[str, Any]:
        doc_user = doctor.user
        full_name = doc_user.full_name if doc_user else "Doctor"
        return {
            "resourceType": "Practitioner",
            "id": f"velora-doctor-{doctor.id}",
            "meta": {
                "profile": ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/Practitioner"],
            },
            "identifier": [
                {
                    "system": "https://hpr.abdm.gov.in",
                    "value": doctor.medical_license_number,
                }
            ],
            "name": [{"text": f"Dr. {full_name}".strip()}],
            "telecom": [{"system": "phone", "value": doctor.phone}],
            "qualification": [
                {
                    "code": {"text": doctor.qualification},
                    "issuer": {"display": doctor.hospital_name or "Medical Council"},
                }
            ],
        }

    @staticmethod
    def appointment_to_fhir(appointment: Appointment) -> Dict[str, Any]:
        start_time = f"{appointment.appointment_date}T{appointment.appointment_start}" if appointment.appointment_start else None
        end_time = f"{appointment.appointment_date}T{appointment.appointment_end}" if appointment.appointment_end else None

        status_map = {
            "PENDING": "planned",
            "CONFIRMED": "booked",
            "CHECKED_IN": "arrived",
            "IN_PROGRESS": "in-progress",
            "COMPLETED": "finished",
            "CANCELLED": "cancelled",
            "NO_SHOW": "noshow",
        }

        return {
            "resourceType": "Encounter",
            "id": f"velora-encounter-{appointment.id}",
            "meta": {
                "profile": ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/Encounter"],
            },
            "status": status_map.get(str(appointment.status.value if hasattr(appointment.status, "value") else appointment.status), "planned"),
            "class": {
                "system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
                "code": "AMB",
                "display": "ambulatory",
            },
            "subject": {"reference": f"Patient/velora-patient-{appointment.patient_id}"},
            "period": {
                "start": start_time,
                "end": end_time,
            },
            "reasonCode": [{"text": appointment.reason}],
        }

    @staticmethod
    def prescription_to_fhir(prescription: Prescription) -> Dict[str, Any]:
        med_requests = []
        for item in prescription.items or []:
            med_requests.append({
                "resourceType": "MedicationRequest",
                "id": f"velora-med-{item.id}",
                "status": "active",
                "intent": "order",
                "medicationCodeableConcept": {
                    "text": item.medicine_name,
                },
                "dosageInstruction": [
                    {
                        "text": f"{item.dosage}, {item.frequency} for {item.duration_days} days. {item.instructions or ''}".strip(),
                        "route": {"text": item.route or "Oral"},
                    }
                ],
            })

        return {
            "resourceType": "Bundle",
            "id": f"velora-prescription-bundle-{prescription.id}",
            "type": "collection",
            "timestamp": prescription.prescription_date.isoformat() if prescription.prescription_date else datetime.utcnow().isoformat(),
            "entry": [{"resource": med} for med in med_requests],
        }

    @staticmethod
    def medical_record_to_fhir(record: MedicalRecord) -> Dict[str, Any]:
        entries: List[Dict[str, Any]] = []

        # Condition / Diagnosis
        if record.diagnosis:
            entries.append({
                "resourceType": "Condition",
                "id": f"velora-condition-{record.id}",
                "clinicalStatus": {
                    "coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-clinical", "code": "active"}]
                },
                "code": {"text": record.diagnosis},
                "subject": {"reference": f"Patient/velora-patient-{record.patient_id}"},
                "onsetDateTime": record.created_at.isoformat() if record.created_at else datetime.utcnow().isoformat(),
            })

        # Vitals as Observations
        if record.vital_signs and isinstance(record.vital_signs, dict):
            for vital_name, vital_val in record.vital_signs.items():
                entries.append({
                    "resourceType": "Observation",
                    "id": f"velora-obs-{record.id}-{vital_name.lower()}",
                    "status": "final",
                    "category": [
                        {
                            "coding": [
                                {
                                    "system": "http://terminology.hl7.org/CodeSystem/observation-category",
                                    "code": "vital-signs",
                                }
                            ]
                        }
                    ],
                    "code": {"text": vital_name.replace("_", " ").title()},
                    "valueString": str(vital_val),
                })

        return {
            "resourceType": "Bundle",
            "id": f"velora-record-bundle-{record.id}",
            "type": "collection",
            "timestamp": record.created_at.isoformat() if record.created_at else datetime.utcnow().isoformat(),
            "entry": [{"resource": r} for r in entries],
        }

    @staticmethod
    def document_to_fhir(doc: MedicalDocument) -> Dict[str, Any]:
        return {
            "resourceType": "DocumentReference",
            "id": f"velora-doc-{doc.id}",
            "status": "current",
            "type": {
                "text": str(doc.document_category.value if hasattr(doc.document_category, "value") else doc.document_category),
            },
            "subject": {"reference": f"Patient/velora-patient-{doc.patient_id}"},
            "date": doc.upload_date.isoformat() if doc.upload_date else datetime.utcnow().isoformat(),
            "description": doc.description or doc.original_filename,
            "content": [
                {
                    "attachment": {
                        "contentType": doc.mime_type,
                        "title": doc.original_filename,
                        "size": doc.file_size,
                    }
                }
            ],
        }

    @staticmethod
    def research_study_to_fhir(trial: Any) -> Dict[str, Any]:
        """Maps ClinicalTrial to HL7 FHIR R4 ResearchStudy resource."""
        return {
            "resourceType": "ResearchStudy",
            "id": f"velora-study-{trial.id}",
            "identifier": [
                {
                    "system": "https://ctri.nic.in",
                    "value": trial.trial_id,
                }
            ],
            "title": trial.title,
            "status": "active" if trial.status in ("Active", "Recruiting") else "draft",
            "phase": {
                "coding": [
                    {
                        "system": "http://terminology.hl7.org/CodeSystem/research-study-phase",
                        "code": trial.study_phase.lower().replace(" ", "-"),
                        "display": trial.study_phase,
                    }
                ]
            },
            "sponsor": {
                "display": trial.sponsor,
            },
            "principalInvestigator": {
                "display": trial.principal_investigator,
            },
            "description": trial.objectives,
        }

    @staticmethod
    def research_subject_to_fhir(participant: Any, trial_id_str: str) -> Dict[str, Any]:
        """Maps TrialParticipant to HL7 FHIR R4 ResearchSubject resource."""
        return {
            "resourceType": "ResearchSubject",
            "id": f"velora-subject-{participant.id}",
            "identifier": [
                {
                    "system": "https://velorahealth.com/trials/subjects",
                    "value": participant.subject_id,
                }
            ],
            "status": (participant.study_status or "enrolled").lower(),
            "study": {
                "reference": f"ResearchStudy/velora-study-{participant.trial_id}",
                "display": trial_id_str,
            },
            "individual": {
                "reference": f"Patient/velora-patient-{participant.patient_id}" if participant.patient_id else "Anonymous/Subject",
                "display": participant.subject_id,
            },
            "assignedArm": participant.randomization_group,
        }

    @staticmethod
    def to_cdisc_sdtm_dm(participant: Any, trial_id_str: str) -> Dict[str, Any]:
        """Maps TrialParticipant to CDISC SDTM Demographics (DM) domain representation."""
        return {
            "DOMAIN": "DM",
            "STUDYID": trial_id_str,
            "USUBJID": f"{trial_id_str}-{participant.subject_id}",
            "SUBJID": participant.subject_id,
            "RFSTDTC": participant.screening_date.isoformat() if participant.screening_date else None,
            "RFICDTC": participant.consent_date.isoformat() if participant.consent_date else None,
            "ARM": participant.randomization_group or "UNASSIGNED",
            "ACTARM": participant.randomization_group or "UNASSIGNED",
            "COUNTRY": "IND",
        }

    @staticmethod
    def to_cdisc_sdtm_ae(ae: Any, trial_id_str: str, subject_id_str: str) -> Dict[str, Any]:
        """Maps AdverseEvent to CDISC SDTM Adverse Events (AE) domain representation."""
        return {
            "DOMAIN": "AE",
            "STUDYID": trial_id_str,
            "USUBJID": f"{trial_id_str}-{subject_id_str}",
            "AETERM": ae.term,
            "AESER": "Y" if ae.is_serious else "N",
            "AESEV": (ae.severity or "MILD").upper(),
            "AESTDTC": ae.onset_date.isoformat() if ae.onset_date else None,
            "AEENDTC": ae.resolution_date.isoformat() if ae.resolution_date else None,
            "AEOUT": (ae.outcome or "UNKNOWN").upper(),
            "AEREL": (ae.causality_assessment or "POSSIBLE").upper(),
        }


fhir_converter = FHIRConverter()
