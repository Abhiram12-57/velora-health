from datetime import datetime
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.db.database import Base


class AbdmConnection(Base):
    __tablename__ = "abdm_connections"

    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(String(100), nullable=False)
    mode = Column(String(30), nullable=False, default="sandbox")
    status = Column(String(30), nullable=False, default="DISCONNECTED")
    last_heartbeat = Column(DateTime, nullable=True)
    active_token_expires_at = Column(DateTime, nullable=True)
    metadata_info = Column(JSON, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class AbdmPatientLink(Base):
    __tablename__ = "abdm_patient_links"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), unique=True, nullable=False, index=True)
    abha_number = Column(String(30), nullable=False, index=True)
    abha_address = Column(String(100), nullable=False, index=True)
    link_status = Column(String(30), nullable=False, default="ACTIVE")
    auth_method = Column(String(30), nullable=False, default="MOBILE_OTP")
    linked_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    last_synced_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    consent_status = Column(String(30), nullable=False, default="ACTIVE")
    profile_data = Column(JSON, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    patient = relationship("Patient", backref="abdm_link")


class AbdmConsent(Base):
    __tablename__ = "abdm_consents"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    consent_request_id = Column(String(64), unique=True, nullable=False, index=True)
    consent_artefact_id = Column(String(64), unique=True, nullable=True, index=True)
    requester_type = Column(String(50), nullable=False, default="DOCTOR")
    requester_name = Column(String(255), nullable=False)
    requester_id = Column(String(100), nullable=False)
    facility_name = Column(String(255), nullable=False)
    purpose = Column(String(50), nullable=False, default="CAETR")
    purpose_text = Column(String(255), nullable=False, default="Care Management & Consultation")
    categories = Column(JSON, nullable=False, default=list)
    status = Column(String(30), nullable=False, default="REQUESTED", index=True)
    duration_type = Column(String(30), nullable=False, default="48_HOURS")
    valid_from = Column(DateTime, nullable=False, default=datetime.utcnow)
    valid_to = Column(DateTime, nullable=False)
    granted_at = Column(DateTime, nullable=True)
    denied_at = Column(DateTime, nullable=True)
    revoked_at = Column(DateTime, nullable=True)
    audit_trail = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    patient = relationship("Patient", backref="abdm_consents")


class AbdmRecordReference(Base):
    __tablename__ = "abdm_record_references"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    external_identifier = Column(String(100), unique=True, nullable=False, index=True)
    source_system = Column(String(100), nullable=False, default="ABDM Gateway")
    source_facility = Column(String(255), nullable=False)
    facility_hfr_id = Column(String(100), nullable=True)
    record_type = Column(String(50), nullable=False, index=True)
    record_date = Column(DateTime, nullable=False, index=True)
    consent_reference = Column(String(64), nullable=True, index=True)
    fhir_resource_type = Column(String(50), nullable=False)
    fhir_bundle = Column(JSON, nullable=False)
    summary_text = Column(Text, nullable=True)
    retrieved_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    patient = relationship("Patient", backref="abdm_records")


class AbdmFacilityReference(Base):
    __tablename__ = "abdm_facility_references"

    id = Column(Integer, primary_key=True, index=True)
    hfr_id = Column(String(100), unique=True, nullable=False, index=True)
    facility_name = Column(String(255), nullable=False, index=True)
    facility_type = Column(String(50), nullable=False, index=True)
    state = Column(String(100), nullable=False, index=True)
    district = Column(String(100), nullable=False, index=True)
    address = Column(String(500), nullable=True)
    contact_number = Column(String(50), nullable=True)
    is_verified = Column(Boolean, nullable=False, default=True)
    is_demo_data = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


class AbdmProfessionalReference(Base):
    __tablename__ = "abdm_professional_references"

    id = Column(Integer, primary_key=True, index=True)
    hpr_id = Column(String(100), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False, index=True)
    registration_number = Column(String(100), nullable=False, index=True)
    system_of_medicine = Column(String(100), nullable=False, index=True)
    qualifications = Column(String(255), nullable=True)
    facility_hfr_id = Column(String(100), nullable=True)
    is_verified = Column(Boolean, nullable=False, default=True)
    is_demo_data = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


class AbdmAuditEvent(Base):
    __tablename__ = "abdm_audit_events"

    id = Column(Integer, primary_key=True, index=True)
    event_type = Column(String(50), nullable=False, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    action = Column(String(100), nullable=False)
    resource_type = Column(String(50), nullable=False)
    resource_id = Column(String(100), nullable=True)
    status = Column(String(30), nullable=False, default="SUCCESS")
    details = Column(JSON, nullable=True)
    ip_address = Column(String(50), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
