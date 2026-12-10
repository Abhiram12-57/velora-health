from datetime import date, datetime
from sqlalchemy import Boolean, Column, Date, DateTime, Float, ForeignKey, Integer, LargeBinary, String, Text
from sqlalchemy.orm import deferred, relationship

from app.db.database import Base


class ClinicalTrial(Base):
    __tablename__ = "clinical_trials"

    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(String(100), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    acronym = Column(String(60), nullable=True)
    objectives = Column(Text, nullable=False)
    study_phase = Column(String(50), nullable=False, default="Phase II")
    sponsor = Column(String(150), nullable=False, default="All India Institute of Ayurveda (AIIA)")
    principal_investigator = Column(String(150), nullable=False)
    pi_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    intervention_type = Column(String(100), nullable=False, default="Ayurvedic Formulation")
    intervention_details = Column(Text, nullable=True)
    eligibility_criteria = Column(Text, nullable=True)

    target_sample_size = Column(Integer, nullable=False, default=0)
    enrolled_count = Column(Integer, nullable=False, default=0)
    study_duration_months = Column(Integer, nullable=False, default=12)

    start_date = Column(Date, nullable=True)
    expected_end_date = Column(Date, nullable=True)
    status = Column(String(50), nullable=False, default="Planning")
    is_demo = Column(Boolean, nullable=False, default=False)

    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(
        DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    protocols = relationship("TrialProtocol", back_populates="trial", cascade="all, delete-orphan")
    sites = relationship("ResearchSite", back_populates="trial", cascade="all, delete-orphan")
    participants = relationship("TrialParticipant", back_populates="trial", cascade="all, delete-orphan")
    milestones = relationship("TrialMilestone", back_populates="trial", cascade="all, delete-orphan")
    deviations = relationship("ProtocolDeviation", back_populates="trial", cascade="all, delete-orphan")
    ethics_submissions = relationship("EthicsSubmission", back_populates="trial", cascade="all, delete-orphan")
    regulatory_submissions = relationship("RegulatorySubmission", back_populates="trial", cascade="all, delete-orphan")
    adverse_events = relationship("AdverseEvent", back_populates="trial", cascade="all, delete-orphan")
    documents = relationship("TrialDocument", back_populates="trial", cascade="all, delete-orphan")
    audit_events = relationship("TrialAuditEvent", back_populates="trial", cascade="all, delete-orphan")


class TrialProtocol(Base):
    __tablename__ = "trial_protocols"

    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False, index=True)
    version = Column(String(20), nullable=False, default="1.0")
    amendment_number = Column(Integer, nullable=False, default=0)
    primary_endpoints = Column(Text, nullable=False)
    secondary_endpoints = Column(Text, nullable=True)
    visit_schedule = Column(Text, nullable=True)  # JSON formatted schedule
    assessments_schedule = Column(Text, nullable=True)
    approval_status = Column(String(50), nullable=False, default="Not submitted")
    effective_date = Column(Date, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trial = relationship("ClinicalTrial", back_populates="protocols")


class ResearchSite(Base):
    __tablename__ = "research_sites"

    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False, index=True)
    site_code = Column(String(50), nullable=False)
    facility_name = Column(String(200), nullable=False)
    organization = Column(String(150), nullable=False)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    investigator_name = Column(String(150), nullable=False)
    coordinator_name = Column(String(150), nullable=True)
    target_participants = Column(Integer, nullable=False, default=50)
    enrolled_participants = Column(Integer, nullable=False, default=0)
    status = Column(String(50), nullable=False, default="Active")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trial = relationship("ClinicalTrial", back_populates="sites")
    participants = relationship("TrialParticipant", back_populates="site")
    investigators = relationship("TrialInvestigator", back_populates="site", cascade="all, delete-orphan")


class TrialInvestigator(Base):
    __tablename__ = "trial_investigators"
    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False, index=True)
    site_id = Column(Integer, ForeignKey("research_sites.id", ondelete="CASCADE"), nullable=False, index=True)
    full_name = Column(String(150), nullable=False)
    role = Column(String(80), nullable=False)
    qualification = Column(String(255), nullable=True)
    registration_information = Column(String(255), nullable=True)
    email = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    site = relationship("ResearchSite", back_populates="investigators")


class TrialParticipant(Base):
    __tablename__ = "trial_participants"

    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False, index=True)
    site_id = Column(Integer, ForeignKey("research_sites.id", ondelete="CASCADE"), nullable=False, index=True)
    subject_id = Column(String(50), nullable=False, index=True)  # Pseudonymized identifier
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="SET NULL"), nullable=True)

    screening_date = Column(Date, nullable=True)
    consent_obtained = Column(Boolean, nullable=False, default=False)
    consent_date = Column(Date, nullable=True)
    randomization_group = Column(String(100), nullable=True)
    screening_status = Column(String(50), nullable=False, default="Eligible")
    study_status = Column(String(50), nullable=False, default="Enrolled")
    is_demo = Column(Boolean, nullable=False, default=False)

    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(
        DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    trial = relationship("ClinicalTrial", back_populates="participants")
    site = relationship("ResearchSite", back_populates="participants")
    visits = relationship("TrialVisit", back_populates="participant", cascade="all, delete-orphan")
    adverse_events = relationship("AdverseEvent", back_populates="participant", cascade="all, delete-orphan")


class TrialVisit(Base):
    __tablename__ = "trial_visits"

    id = Column(Integer, primary_key=True, index=True)
    participant_id = Column(Integer, ForeignKey("trial_participants.id", ondelete="CASCADE"), nullable=False, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False)
    visit_name = Column(String(100), nullable=False)
    visit_number = Column(Integer, nullable=False, default=1)
    planned_date = Column(Date, nullable=False)
    actual_date = Column(Date, nullable=True)
    status = Column(String(50), nullable=False, default="Scheduled")
    crf_status = Column(String(50), nullable=False, default="Pending")
    clinical_notes = Column(Text, nullable=True)
    missing_data_items = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    participant = relationship("TrialParticipant", back_populates="visits")


class ProtocolDeviation(Base):
    __tablename__ = "protocol_deviations"

    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False, index=True)
    site_id = Column(Integer, ForeignKey("research_sites.id", ondelete="SET NULL"), nullable=True)
    participant_id = Column(Integer, ForeignKey("trial_participants.id", ondelete="SET NULL"), nullable=True)
    deviation_code = Column(String(50), nullable=False)
    category = Column(String(100), nullable=False)
    severity = Column(String(50), nullable=False, default="Minor")
    description = Column(Text, nullable=False)
    identified_date = Column(Date, nullable=False, default=date.today)
    corrective_action = Column(Text, nullable=True)
    preventive_action = Column(Text, nullable=True)
    status = Column(String(50), nullable=False, default="Open")
    resolved_date = Column(Date, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trial = relationship("ClinicalTrial", back_populates="deviations")


class EthicsSubmission(Base):
    __tablename__ = "ethics_submissions"

    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False, index=True)
    committee_name = Column(String(200), nullable=False)
    submission_number = Column(String(100), nullable=False)
    submitted_date = Column(Date, nullable=False)
    status = Column(String(50), nullable=False, default="Submitted")
    approval_number = Column(String(100), nullable=True)
    approval_date = Column(Date, nullable=True)
    valid_until = Column(Date, nullable=True)
    review_comments = Column(Text, nullable=True)
    document_reference = Column(String(255), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trial = relationship("ClinicalTrial", back_populates="ethics_submissions")


class RegulatorySubmission(Base):
    __tablename__ = "regulatory_submissions"

    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False, index=True)
    ctri_registration_number = Column(String(100), nullable=True)
    ctri_status = Column(String(50), nullable=False, default="Not applied")
    submission_date = Column(Date, nullable=True)
    registration_date = Column(Date, nullable=True)
    ndct_compliance_status = Column(String(50), nullable=False, default="Not assessed")
    ndct_checklist_summary = Column(Text, nullable=True)
    annual_report_due_date = Column(Date, nullable=True)
    regulatory_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trial = relationship("ClinicalTrial", back_populates="regulatory_submissions")


class AdverseEvent(Base):
    __tablename__ = "adverse_events"

    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False, index=True)
    participant_id = Column(Integer, ForeignKey("trial_participants.id", ondelete="CASCADE"), nullable=False, index=True)
    ae_code = Column(String(50), nullable=False)
    term = Column(String(200), nullable=False)
    is_serious = Column(Boolean, nullable=False, default=False)
    seriousness_criteria = Column(String(100), nullable=True)
    severity = Column(String(50), nullable=False, default="Mild")
    onset_date = Column(Date, nullable=False)
    resolution_date = Column(Date, nullable=True)
    suspected_intervention = Column(String(200), nullable=False)
    causality_assessment = Column(String(50), nullable=False, default="Possible")
    outcome = Column(String(50), nullable=False, default="Recovering")
    action_taken_with_study_drug = Column(String(100), nullable=False, default="Dose Not Changed")
    reported_to_ethics = Column(Boolean, nullable=False, default=True)
    reported_to_cdsco = Column(Boolean, nullable=False, default=False)
    status = Column(String(50), nullable=False, default="Open")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trial = relationship("ClinicalTrial", back_populates="adverse_events")
    participant = relationship("TrialParticipant", back_populates="adverse_events")


class TrialMilestone(Base):
    __tablename__ = "trial_milestones"

    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(150), nullable=False)
    target_date = Column(Date, nullable=False)
    completed_date = Column(Date, nullable=True)
    status = Column(String(50), nullable=False, default="Pending")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trial = relationship("ClinicalTrial", back_populates="milestones")


class TrialDocument(Base):
    __tablename__ = "trial_documents"

    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False, index=True)
    site_id = Column(Integer, ForeignKey("research_sites.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(200), nullable=False)
    document_type = Column(String(100), nullable=False)
    file_path = Column(String(255), nullable=False)
    file_content = deferred(Column(LargeBinary, nullable=True))
    file_type = Column(String(20), nullable=False, default="pdf")
    file_size = Column(Integer, nullable=False, default=0)
    extracted_text = Column(Text, nullable=True)
    ai_summary = Column(Text, nullable=True)
    processing_status = Column(String(30), nullable=False, default="pending")
    ocr_status = Column(String(30), nullable=False, default="pending")
    ai_analysis_status = Column(String(30), nullable=False, default="not_requested")
    uploaded_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trial = relationship("ClinicalTrial", back_populates="documents")


class TrialAuditEvent(Base):
    __tablename__ = "trial_audit_events"

    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(100), nullable=False)
    entity_type = Column(String(100), nullable=False)
    entity_id = Column(String(50), nullable=False)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trial = relationship("ClinicalTrial", back_populates="audit_events")
