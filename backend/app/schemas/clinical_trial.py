from datetime import date, datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class TrialBase(BaseModel):
    trial_id: str
    title: str
    acronym: Optional[str] = None
    objectives: str
    study_phase: str = "Phase II"
    sponsor: str = "All India Institute of Ayurveda (AIIA)"
    principal_investigator: str
    intervention_type: str = "Ayurvedic Formulation"
    intervention_details: Optional[str] = None
    eligibility_criteria: Optional[str] = None
    target_sample_size: int = 0
    study_duration_months: int = 12
    start_date: Optional[date] = None
    expected_end_date: Optional[date] = None
    status: str = "Planning"
    is_demo: bool = False


class TrialCreate(TrialBase):
    pass


class TrialUpdate(BaseModel):
    title: Optional[str] = None
    acronym: Optional[str] = None
    objectives: Optional[str] = None
    study_phase: Optional[str] = None
    sponsor: Optional[str] = None
    principal_investigator: Optional[str] = None
    intervention_type: Optional[str] = None
    intervention_details: Optional[str] = None
    eligibility_criteria: Optional[str] = None
    target_sample_size: Optional[int] = None
    study_duration_months: Optional[int] = None
    start_date: Optional[date] = None
    expected_end_date: Optional[date] = None
    status: Optional[str] = None


class ProtocolResponse(BaseModel):
    id: int
    trial_id: int
    version: str
    amendment_number: int
    primary_endpoints: str
    secondary_endpoints: Optional[str] = None
    visit_schedule: Optional[str] = None
    assessments_schedule: Optional[str] = None
    approval_status: str
    effective_date: Optional[date] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SiteResponse(BaseModel):
    id: int
    trial_id: int
    site_code: str
    facility_name: str
    organization: str
    city: str
    state: str
    investigator_name: str
    coordinator_name: Optional[str] = None
    target_participants: int
    enrolled_participants: int
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SiteCreate(BaseModel):
    site_code: str
    facility_name: str
    organization: str
    city: str
    state: str
    investigator_name: str
    coordinator_name: Optional[str] = None
    target_participants: int = 50
    status: str = "Active"


class InvestigatorCreate(BaseModel):
    site_id: int
    full_name: str
    role: str
    qualification: Optional[str] = None
    registration_information: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    is_active: bool = True


class InvestigatorResponse(InvestigatorCreate):
    id: int
    trial_id: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class MilestoneCreate(BaseModel):
    title: str
    target_date: date
    status: str = "Planned"
    completed_date: Optional[date] = None


class MilestoneResponse(MilestoneCreate):
    id: int
    trial_id: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class ParticipantResponse(BaseModel):
    id: int
    trial_id: int
    site_id: int
    subject_id: str
    patient_id: Optional[int] = None
    screening_date: Optional[date] = None
    consent_obtained: bool
    consent_date: Optional[date] = None
    randomization_group: Optional[str] = None
    screening_status: str
    study_status: str
    is_demo: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ParticipantCreate(BaseModel):
    site_id: int
    subject_id: str
    patient_id: Optional[int] = None
    screening_date: Optional[date] = None
    consent_obtained: bool = False
    consent_date: Optional[date] = None
    randomization_group: Optional[str] = None
    screening_status: str = "Eligible"
    study_status: str = "Enrolled"
    is_demo: bool = False


class VisitResponse(BaseModel):
    id: int
    participant_id: int
    trial_id: int
    visit_name: str
    visit_number: int
    planned_date: date
    actual_date: Optional[date] = None
    status: str
    crf_status: str
    clinical_notes: Optional[str] = None
    missing_data_items: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class VisitCreate(BaseModel):
    participant_id: int
    visit_name: str
    visit_number: int = 1
    planned_date: date
    actual_date: Optional[date] = None
    status: str = "Scheduled"
    crf_status: str = "Pending"
    clinical_notes: Optional[str] = None
    missing_data_items: Optional[str] = None


class ProtocolCreate(BaseModel):
    version: str
    amendment_number: int = 0
    primary_endpoints: str
    secondary_endpoints: Optional[str] = None
    visit_schedule: Optional[str] = None
    assessments_schedule: Optional[str] = None
    approval_status: str = "Not submitted"
    effective_date: Optional[date] = None


class EthicsCreate(BaseModel):
    committee_name: str
    submission_number: str
    submitted_date: date
    status: str = "Submitted"
    approval_number: Optional[str] = None
    approval_date: Optional[date] = None
    valid_until: Optional[date] = None
    review_comments: Optional[str] = None


class RegulatoryCreate(BaseModel):
    ctri_registration_number: Optional[str] = None
    ctri_status: str = "Not applied"
    submission_date: Optional[date] = None
    registration_date: Optional[date] = None
    ndct_compliance_status: str = "Not assessed"
    ndct_checklist_summary: Optional[str] = None
    annual_report_due_date: Optional[date] = None
    regulatory_notes: Optional[str] = None


class TrialDocumentResponse(BaseModel):
    id: int
    trial_id: int
    site_id: Optional[int] = None
    title: str
    document_type: str
    file_type: str
    file_size: int
    processing_status: str
    ocr_status: str
    ai_analysis_status: str
    extracted_text: Optional[str] = None
    ai_summary: Optional[str] = None
    uploaded_by_user_id: Optional[int] = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class TrialDocumentQuestion(BaseModel):
    question: str = Field(min_length=2, max_length=1000)


class TrialDocumentAnswer(BaseModel):
    answer: str
    document_id: int
    source: str


class DeviationResponse(BaseModel):
    id: int
    trial_id: int
    site_id: Optional[int] = None
    participant_id: Optional[int] = None
    deviation_code: str
    category: str
    severity: str
    description: str
    identified_date: date
    corrective_action: Optional[str] = None
    preventive_action: Optional[str] = None
    status: str
    resolved_date: Optional[date] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DeviationCreate(BaseModel):
    site_id: Optional[int] = None
    participant_id: Optional[int] = None
    deviation_code: str
    category: str
    severity: str = "Minor"
    description: str
    identified_date: date
    corrective_action: Optional[str] = None
    preventive_action: Optional[str] = None
    status: str = "Open"


class EthicsResponse(BaseModel):
    id: int
    trial_id: int
    committee_name: str
    submission_number: str
    submitted_date: date
    status: str
    approval_number: Optional[str] = None
    approval_date: Optional[date] = None
    valid_until: Optional[date] = None
    review_comments: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RegulatoryResponse(BaseModel):
    id: int
    trial_id: int
    ctri_registration_number: Optional[str] = None
    ctri_status: str
    submission_date: Optional[date] = None
    registration_date: Optional[date] = None
    ndct_compliance_status: str
    ndct_checklist_summary: Optional[str] = None
    annual_report_due_date: Optional[date] = None
    regulatory_notes: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AdverseEventResponse(BaseModel):
    id: int
    trial_id: int
    participant_id: int
    ae_code: str
    term: str
    is_serious: bool
    seriousness_criteria: Optional[str] = None
    severity: str
    onset_date: date
    resolution_date: Optional[date] = None
    suspected_intervention: str
    causality_assessment: str
    outcome: str
    action_taken_with_study_drug: str
    reported_to_ethics: bool
    reported_to_cdsco: bool
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AdverseEventCreate(BaseModel):
    participant_id: int
    ae_code: str
    term: str
    is_serious: bool = False
    seriousness_criteria: Optional[str] = None
    severity: str = "Mild"
    onset_date: date
    resolution_date: Optional[date] = None
    suspected_intervention: str
    causality_assessment: str = "Possible"
    outcome: str = "Recovering"
    action_taken_with_study_drug: str = "Dose Not Changed"
    reported_to_ethics: bool = True
    reported_to_cdsco: bool = False
    status: str = "Open"


class TrialSummaryResponse(TrialBase):
    id: int
    enrolled_count: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TrialDetailResponse(TrialSummaryResponse):
    protocols: List[ProtocolResponse] = []
    sites: List[SiteResponse] = []
    deviations: List[DeviationResponse] = []
    ethics_submissions: List[EthicsResponse] = []
    regulatory_submissions: List[RegulatoryResponse] = []
    adverse_events: List[AdverseEventResponse] = []


class TrialDashboardKPIs(BaseModel):
    trial_id: str
    title: str
    phase: str
    status: str
    total_target: int
    total_enrolled: int
    recruitment_rate_percentage: float
    total_sites: int
    active_sites: int
    total_visits: int
    completed_visits: int
    overdue_visits: int
    total_deviations: int
    open_deviations: int
    total_adverse_events: int
    serious_adverse_events: int
    ethics_status: str
    ctri_status: str
    data_quality_score: Optional[float] = None
    is_demo: bool = False


class ResearchAIQueryRequest(BaseModel):
    trial_id: Optional[int] = None
    question: str
    document_id: Optional[int] = None


class ResearchAIQueryResponse(BaseModel):
    message: str
    provider: str
    source: str
    conversation_id: Optional[str] = None
    safety_notice: str
    created_at: str
