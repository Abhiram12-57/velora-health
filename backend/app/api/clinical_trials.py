from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.clinical_trial import AdverseEvent, ClinicalTrial, ProtocolDeviation, ResearchSite, TrialParticipant, TrialVisit, TrialProtocol, EthicsSubmission, RegulatorySubmission, TrialInvestigator, TrialDocument, TrialAuditEvent, TrialMilestone
from app.models.user import User, UserRole
from app.schemas.clinical_trial import (
    AdverseEventCreate,
    AdverseEventResponse,
    DeviationCreate,
    DeviationResponse,
    ParticipantCreate,
    ParticipantResponse,
    ResearchAIQueryRequest,
    ResearchAIQueryResponse,
    SiteCreate,
    SiteResponse,
    TrialCreate,
    TrialDashboardKPIs,
    TrialDetailResponse,
    TrialSummaryResponse,
    VisitCreate, VisitResponse, ProtocolCreate, EthicsCreate, RegulatoryCreate,
    ProtocolResponse, EthicsResponse, RegulatoryResponse,
    InvestigatorCreate, InvestigatorResponse,
    TrialDocumentResponse, TrialDocumentQuestion, TrialDocumentAnswer,
    MilestoneCreate, MilestoneResponse,
)
from app.services.clinical_trial_service import (
    create_trial,
    get_trial_detail,
    get_trial_kpis,
    list_trials,
    query_research_ai,
)

router = APIRouter(
    prefix="/trials",
    tags=["Clinical Research & CTMS (SIH26046)"],
)


def _require_trial_writer(db: Session, trial_id: int, current_user: User) -> ClinicalTrial:
    if current_user.role not in (UserRole.ADMIN, UserRole.DOCTOR):
        raise HTTPException(status_code=403, detail="Researcher or administrator role required")
    trial = db.query(ClinicalTrial).filter_by(id=trial_id).first()
    if trial is None:
        raise HTTPException(status_code=404, detail="Clinical trial not found")
    if current_user.role != UserRole.ADMIN and not trial.is_demo and trial.pi_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This trial is not assigned to your account")
    return trial


def _require_research_role(current_user: User) -> None:
    if current_user.role not in (UserRole.ADMIN, UserRole.DOCTOR):
        raise HTTPException(status_code=403, detail="Researcher or administrator role required")


def _audit_mutation(db: Session, trial_id: int, current_user: User, action: str, entity: str, entity_id: int) -> None:
    db.add(TrialAuditEvent(
        trial_id=trial_id, user_id=current_user.id, action=action,
        entity_type=entity, entity_id=str(entity_id), details=f"{action} {entity} #{entity_id}",
    ))


def _patch_fields(item, payload: dict, allowed: set, labels: dict) -> None:
    changes = set(payload)
    if not changes or changes - allowed:
        raise HTTPException(status_code=422, detail="No changes supplied or unsupported fields")
    for key, value in payload.items():
        if key in labels and value not in labels[key]:
            raise HTTPException(status_code=422, detail=f"Invalid {key}")
        if key in {"planned_date", "actual_date", "target_date", "completed_date", "identified_date", "resolved_date", "approval_date", "valid_until", "submission_date", "registration_date", "annual_report_due_date", "onset_date", "resolution_date", "screening_date", "consent_date"} and isinstance(value, str):
            try:
                value = date.fromisoformat(value)
            except ValueError as exc:
                raise HTTPException(status_code=422, detail=f"Invalid date for {key}") from exc
        setattr(item, key, value)


@router.get(
    "",
    response_model=List[TrialSummaryResponse],
    summary="List all clinical trials (GCP/AIIA CTMS)",
)
def fetch_trials(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[TrialSummaryResponse]:
    _require_research_role(current_user)
    return list_trials(db, current_user)


@router.post(
    "",
    response_model=TrialSummaryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new clinical trial",
)
def register_trial(
    payload: TrialCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TrialSummaryResponse:
    return create_trial(db, current_user, payload)


@router.get(
    "/{trial_id}",
    response_model=TrialDetailResponse,
    summary="Retrieve full clinical trial dossier including protocols, sites, ethics, regulatory, and safety",
)
def fetch_trial(
    trial_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TrialDetailResponse:
    _require_trial_writer(db, trial_id, current_user)
    return get_trial_detail(db, current_user, trial_id)


@router.get(
    "/{trial_id}/kpis",
    response_model=TrialDashboardKPIs,
    summary="Retrieve role-based CTMS dashboard KPIs and metrics",
)
def fetch_kpis(
    trial_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TrialDashboardKPIs:
    _require_trial_writer(db, trial_id, current_user)
    return get_trial_kpis(db, current_user, trial_id)


@router.post(
    "/research-ai",
    response_model=ResearchAIQueryResponse,
    summary="Grounded Clinical Research AI Assistant for protocol and trial queries",
)
def ask_research_ai(
    payload: ResearchAIQueryRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResearchAIQueryResponse:
    _require_research_role(current_user)
    return query_research_ai(db, current_user, payload)


@router.post(
    "/{trial_id}/sites",
    response_model=SiteResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a research site to a clinical trial",
)
def add_site(
    trial_id: int,
    payload: SiteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SiteResponse:
    _require_trial_writer(db, trial_id, current_user)
    site = ResearchSite(
        trial_id=trial_id,
        site_code=payload.site_code,
        facility_name=payload.facility_name,
        organization=payload.organization,
        city=payload.city,
        state=payload.state,
        investigator_name=payload.investigator_name,
        coordinator_name=payload.coordinator_name,
        target_participants=payload.target_participants,
        status=payload.status,
    )
    db.add(site)
    db.flush()
    _audit_mutation(db, trial_id, current_user, "CREATE", "ResearchSite", site.id)
    db.commit()
    db.refresh(site)
    return SiteResponse.model_validate(site)


@router.post(
    "/{trial_id}/participants",
    response_model=ParticipantResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Enroll a participant in a clinical trial",
)
def add_participant(
    trial_id: int,
    payload: ParticipantCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ParticipantResponse:
    _require_trial_writer(db, trial_id, current_user)
    if not payload.consent_obtained or payload.consent_date is None:
        raise HTTPException(status_code=422, detail="Documented participant consent is required before enrollment")
    site = db.query(ResearchSite).filter_by(id=payload.site_id, trial_id=trial_id).first()
    if site is None:
        raise HTTPException(status_code=422, detail="Research site does not belong to this trial")
    if db.query(TrialParticipant).filter_by(trial_id=trial_id, subject_id=payload.subject_id).first():
        raise HTTPException(status_code=409, detail="Subject identifier already exists in this trial")
    if payload.patient_id is not None and db.query(TrialParticipant).filter_by(trial_id=trial_id, patient_id=payload.patient_id).first():
        raise HTTPException(status_code=409, detail="Patient is already enrolled in this trial")
    if payload.study_status in {"Enrolled", "Randomized", "Active"} and payload.screening_status != "Eligible":
        raise HTTPException(status_code=422, detail="Participant must be eligible before enrollment")
    participant = TrialParticipant(
        trial_id=trial_id,
        site_id=payload.site_id,
        subject_id=payload.subject_id,
        patient_id=payload.patient_id,
        screening_date=payload.screening_date,
        consent_obtained=payload.consent_obtained,
        consent_date=payload.consent_date,
        randomization_group=payload.randomization_group,
        screening_status=payload.screening_status,
        study_status=payload.study_status,
        is_demo=payload.is_demo,
    )
    db.add(participant)
    db.flush()
    _audit_mutation(db, trial_id, current_user, "CREATE", "TrialParticipant", participant.id)
    _audit_mutation(db, trial_id, current_user, "ENROLL", "TrialParticipant", participant.id)
    db.commit()
    db.refresh(participant)
    return ParticipantResponse.model_validate(participant)


@router.get("/{trial_id}/participants", response_model=List[ParticipantResponse])
def list_participants(trial_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    participants = db.query(TrialParticipant).filter_by(trial_id=trial_id).order_by(TrialParticipant.created_at.desc()).all()
    # Participant identifiers are pseudonymous; avoid exposing the linked patient key here.
    return [ParticipantResponse.model_validate({**p.__dict__, "patient_id": None}) for p in participants]


@router.post(
    "/{trial_id}/deviations",
    response_model=DeviationResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Log a protocol deviation with CAPA",
)
def add_deviation(
    trial_id: int,
    payload: DeviationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DeviationResponse:
    _require_trial_writer(db, trial_id, current_user)
    if payload.site_id is not None and db.query(ResearchSite).filter_by(id=payload.site_id, trial_id=trial_id).first() is None:
        raise HTTPException(status_code=422, detail="Research site does not belong to this trial")
    if payload.participant_id is not None and db.query(TrialParticipant).filter_by(id=payload.participant_id, trial_id=trial_id).first() is None:
        raise HTTPException(status_code=422, detail="Participant does not belong to this trial")
    dev = ProtocolDeviation(
        trial_id=trial_id,
        site_id=payload.site_id,
        participant_id=payload.participant_id,
        deviation_code=payload.deviation_code,
        category=payload.category,
        severity=payload.severity,
        description=payload.description,
        identified_date=payload.identified_date,
        corrective_action=payload.corrective_action,
        preventive_action=payload.preventive_action,
        status=payload.status,
    )
    db.add(dev)
    db.flush()
    _audit_mutation(db, trial_id, current_user, "CREATE", "ProtocolDeviation", dev.id)
    db.commit()
    db.refresh(dev)
    return DeviationResponse.model_validate(dev)


@router.post(
    "/{trial_id}/adverse-events",
    response_model=AdverseEventResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Log an adverse event / pharmacovigilance safety report",
)
def add_adverse_event(
    trial_id: int,
    payload: AdverseEventCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AdverseEventResponse:
    _require_trial_writer(db, trial_id, current_user)
    if db.query(TrialParticipant).filter_by(id=payload.participant_id, trial_id=trial_id).first() is None:
        raise HTTPException(status_code=422, detail="Participant does not belong to this trial")
    ae = AdverseEvent(
        trial_id=trial_id,
        participant_id=payload.participant_id,
        ae_code=payload.ae_code,
        term=payload.term,
        is_serious=payload.is_serious,
        seriousness_criteria=payload.seriousness_criteria,
        severity=payload.severity,
        onset_date=payload.onset_date,
        resolution_date=payload.resolution_date,
        suspected_intervention=payload.suspected_intervention,
        causality_assessment=payload.causality_assessment,
        outcome=payload.outcome,
        action_taken_with_study_drug=payload.action_taken_with_study_drug,
        reported_to_ethics=payload.reported_to_ethics,
        reported_to_cdsco=payload.reported_to_cdsco,
        status=payload.status,
    )
    db.add(ae)
    db.flush()
    _audit_mutation(db, trial_id, current_user, "CREATE", "AdverseEvent", ae.id)
    db.commit()
    db.refresh(ae)
    return AdverseEventResponse.model_validate(ae)


@router.post("/{trial_id}/visits", response_model=VisitResponse, status_code=201)
def add_visit(trial_id: int, payload: VisitCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    participant = db.query(TrialParticipant).filter_by(id=payload.participant_id, trial_id=trial_id).first()
    if participant is None:
        raise HTTPException(status_code=422, detail="Participant does not belong to this trial")
    visit = TrialVisit(trial_id=trial_id, participant_id=participant.id, **payload.model_dump(exclude={"participant_id"}))
    db.add(visit); db.flush()
    _audit_mutation(db, trial_id, current_user, "CREATE", "TrialVisit", visit.id)
    db.commit(); db.refresh(visit)
    return VisitResponse.model_validate(visit)


@router.get("/{trial_id}/visits", response_model=List[VisitResponse])
def list_visits(trial_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    return [VisitResponse.model_validate(v) for v in db.query(TrialVisit).filter_by(trial_id=trial_id).order_by(TrialVisit.planned_date).all()]


@router.post("/{trial_id}/protocols", response_model=ProtocolResponse, status_code=201)
def add_protocol_version(trial_id: int, payload: ProtocolCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    if db.query(TrialProtocol).filter_by(trial_id=trial_id, version=payload.version).first():
        raise HTTPException(status_code=409, detail="Protocol version already exists; versions are immutable")
    protocol = TrialProtocol(trial_id=trial_id, **payload.model_dump())
    db.add(protocol); db.flush()
    _audit_mutation(db, trial_id, current_user, "CREATE_VERSION", "TrialProtocol", protocol.id)
    db.commit(); db.refresh(protocol)
    return ProtocolResponse.model_validate(protocol)


@router.get("/{trial_id}/protocols", response_model=List[ProtocolResponse])
def list_protocol_versions(trial_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    return [ProtocolResponse.model_validate(p) for p in db.query(TrialProtocol).filter_by(trial_id=trial_id).order_by(TrialProtocol.created_at.desc(), TrialProtocol.id.desc()).all()]


@router.post("/{trial_id}/ethics-submissions", response_model=EthicsResponse, status_code=201)
def add_ethics_submission(trial_id: int, payload: EthicsCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    item = EthicsSubmission(trial_id=trial_id, **payload.model_dump())
    db.add(item); db.flush()
    _audit_mutation(db, trial_id, current_user, "CREATE", "EthicsSubmission", item.id)
    db.commit(); db.refresh(item)
    return EthicsResponse.model_validate(item)


@router.post("/{trial_id}/regulatory-submissions", response_model=RegulatoryResponse, status_code=201)
def add_regulatory_submission(trial_id: int, payload: RegulatoryCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    item = RegulatorySubmission(trial_id=trial_id, **payload.model_dump())
    db.add(item); db.flush()
    _audit_mutation(db, trial_id, current_user, "CREATE", "RegulatorySubmission", item.id)
    db.commit(); db.refresh(item)
    return RegulatoryResponse.model_validate(item)


@router.post("/{trial_id}/investigators", response_model=InvestigatorResponse, status_code=201)
def add_investigator(trial_id: int, payload: InvestigatorCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    site = db.query(ResearchSite).filter_by(id=payload.site_id, trial_id=trial_id).first()
    if site is None:
        raise HTTPException(status_code=422, detail="Research site does not belong to this trial")
    record = TrialInvestigator(trial_id=trial_id, **payload.model_dump())
    db.add(record); db.flush()
    _audit_mutation(db, trial_id, current_user, "CREATE", "TrialInvestigator", record.id)
    db.commit(); db.refresh(record)
    return InvestigatorResponse.model_validate(record)


@router.get("/{trial_id}/investigators", response_model=List[InvestigatorResponse])
def list_investigators(trial_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    return [InvestigatorResponse.model_validate(i) for i in db.query(TrialInvestigator).filter_by(trial_id=trial_id).all()]


@router.patch("/{trial_id}/sites/{site_id}", response_model=SiteResponse)
def update_site(trial_id: int, site_id: int, payload: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    item = db.query(ResearchSite).filter_by(id=site_id, trial_id=trial_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Research site not found")
    _patch_fields(item, payload, {"site_code", "facility_name", "organization", "city", "state", "investigator_name", "coordinator_name", "target_participants", "status"}, {"status": {"Active", "Inactive", "Planning", "Closed"}})
    _audit_mutation(db, trial_id, current_user, "UPDATE", "ResearchSite", item.id)
    db.commit(); db.refresh(item)
    return SiteResponse.model_validate(item)


@router.patch("/{trial_id}/investigators/{investigator_id}", response_model=InvestigatorResponse)
def update_investigator(trial_id: int, investigator_id: int, payload: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    item = db.query(TrialInvestigator).filter_by(id=investigator_id, trial_id=trial_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Investigator not found")
    if "site_id" in payload and db.query(ResearchSite).filter_by(id=payload["site_id"], trial_id=trial_id).first() is None:
        raise HTTPException(status_code=422, detail="Research site does not belong to this trial")
    _patch_fields(item, payload, {"site_id", "full_name", "role", "qualification", "registration_information", "email", "phone", "is_active"}, {})
    _audit_mutation(db, trial_id, current_user, "UPDATE", "TrialInvestigator", item.id)
    db.commit(); db.refresh(item)
    return InvestigatorResponse.model_validate(item)


@router.patch("/{trial_id}/participants/{participant_id}", response_model=ParticipantResponse)
def update_participant(trial_id: int, participant_id: int, payload: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    item = db.query(TrialParticipant).filter_by(id=participant_id, trial_id=trial_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Participant not found")
    if "site_id" in payload and db.query(ResearchSite).filter_by(id=payload["site_id"], trial_id=trial_id).first() is None:
        raise HTTPException(status_code=422, detail="Research site does not belong to this trial")
    if "subject_id" in payload and db.query(TrialParticipant).filter(TrialParticipant.trial_id == trial_id, TrialParticipant.subject_id == payload["subject_id"], TrialParticipant.id != item.id).first():
        raise HTTPException(status_code=409, detail="Subject identifier already exists in this trial")
    next_study_status = payload.get("study_status", item.study_status)
    next_screening_status = payload.get("screening_status", item.screening_status)
    next_consent = payload.get("consent_obtained", item.consent_obtained)
    next_consent_date = payload.get("consent_date", item.consent_date)
    if next_study_status in {"Enrolled", "Randomized", "Active"} and (next_screening_status != "Eligible" or not next_consent or not next_consent_date):
        raise HTTPException(status_code=422, detail="Eligibility and documented consent are required before enrollment")
    _patch_fields(item, payload, {"site_id", "subject_id", "screening_date", "consent_obtained", "consent_date", "randomization_group", "screening_status", "study_status"}, {
        "screening_status": {"Pending", "Eligible", "Ineligible", "Screen Failure"},
        "study_status": {"Screened", "Eligible", "Screen Failure", "Enrolled", "Randomized", "Active", "Completed", "Withdrawn"},
    })
    _audit_mutation(db, trial_id, current_user, "UPDATE", "TrialParticipant", item.id)
    db.commit(); db.refresh(item)
    return ParticipantResponse.model_validate(item)


@router.get("/{trial_id}/participants/{participant_id}/timeline", response_model=List[VisitResponse])
def participant_timeline(trial_id: int, participant_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    participant = db.query(TrialParticipant).filter_by(id=participant_id, trial_id=trial_id).first()
    if participant is None:
        raise HTTPException(status_code=404, detail="Participant not found")
    visits = db.query(TrialVisit).filter_by(trial_id=trial_id, participant_id=participant_id).order_by(TrialVisit.planned_date).all()
    return [VisitResponse.model_validate(v) for v in visits]


@router.patch("/{trial_id}/visits/{visit_id}", response_model=VisitResponse)
def update_visit(trial_id: int, visit_id: int, payload: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    item = db.query(TrialVisit).filter_by(id=visit_id, trial_id=trial_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Visit not found")
    _patch_fields(item, payload, {"visit_name", "visit_number", "planned_date", "actual_date", "status", "crf_status", "clinical_notes", "missing_data_items"}, {
        "status": {"Scheduled", "Completed", "Missed", "Rescheduled", "Cancelled"},
    })
    if item.status == "Completed" and item.actual_date is None:
        raise HTTPException(status_code=422, detail="Completed visits require an actual date")
    _audit_mutation(db, trial_id, current_user, "UPDATE", "TrialVisit", item.id)
    db.commit(); db.refresh(item)
    return VisitResponse.model_validate(item)


@router.get("/{trial_id}/milestones", response_model=List[MilestoneResponse])
def list_milestones(trial_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    return [MilestoneResponse.model_validate(m) for m in db.query(TrialMilestone).filter_by(trial_id=trial_id).order_by(TrialMilestone.target_date).all()]


@router.post("/{trial_id}/milestones", response_model=MilestoneResponse, status_code=201)
def create_milestone(trial_id: int, payload: MilestoneCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    if payload.status not in {"Planned", "Pending", "In Progress", "Completed", "Delayed", "Cancelled"}:
        raise HTTPException(status_code=422, detail="Invalid milestone status")
    item = TrialMilestone(trial_id=trial_id, **payload.model_dump())
    db.add(item); db.flush()
    _audit_mutation(db, trial_id, current_user, "CREATE", "TrialMilestone", item.id)
    db.commit(); db.refresh(item)
    return MilestoneResponse.model_validate(item)


@router.patch("/{trial_id}/milestones/{milestone_id}", response_model=MilestoneResponse)
def update_milestone(trial_id: int, milestone_id: int, payload: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    item = db.query(TrialMilestone).filter_by(id=milestone_id, trial_id=trial_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Milestone not found")
    _patch_fields(item, payload, {"title", "target_date", "completed_date", "status"}, {"status": {"Planned", "Pending", "In Progress", "Completed", "Delayed", "Cancelled"}})
    if item.status == "Completed" and item.completed_date is None:
        raise HTTPException(status_code=422, detail="Completed milestones require a completion date")
    _audit_mutation(db, trial_id, current_user, "UPDATE", "TrialMilestone", item.id)
    db.commit(); db.refresh(item)
    return MilestoneResponse.model_validate(item)


@router.patch("/{trial_id}/ethics-submissions/{submission_id}", response_model=EthicsResponse)
def update_ethics_submission(trial_id: int, submission_id: int, payload: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    item = db.query(EthicsSubmission).filter_by(id=submission_id, trial_id=trial_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Ethics submission not found")
    transitions = {
        "Draft": {"Submitted"},
        "Submitted": {"Under Review"},
        "Under Review": {"Modification Required", "Approved", "Rejected"},
        "Modification Required": {"Submitted", "Rejected"},
        "Approved": {"Expired"},
        "Rejected": set(),
        "Expired": set(),
    }
    next_status = payload.get("status", item.status)
    if next_status != item.status and next_status not in transitions.get(item.status, set()):
        raise HTTPException(status_code=422, detail="Invalid ethics workflow transition")
    _patch_fields(item, payload, {"status", "approval_number", "approval_date", "valid_until", "review_comments", "document_reference"}, {"status": {"Draft", "Submitted", "Under Review", "Modification Required", "Approved", "Rejected", "Expired"}})
    if item.status == "Approved" and item.approval_date is None:
        raise HTTPException(status_code=422, detail="Approval tracking requires a decision date")
    _audit_mutation(db, trial_id, current_user, "UPDATE", "EthicsSubmission", item.id)
    db.commit(); db.refresh(item)
    return EthicsResponse.model_validate(item)


@router.patch("/{trial_id}/regulatory-submissions/{submission_id}", response_model=RegulatoryResponse)
def update_regulatory_submission(trial_id: int, submission_id: int, payload: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    item = db.query(RegulatorySubmission).filter_by(id=submission_id, trial_id=trial_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Regulatory submission not found")
    _patch_fields(item, payload, {"ctri_registration_number", "ctri_status", "submission_date", "registration_date", "ndct_compliance_status", "ndct_checklist_summary", "annual_report_due_date", "regulatory_notes"}, {
        "ctri_status": {"Not Submitted", "Not applied", "Submitted", "Pending Verification", "Registered", "Rejected"},
        "ndct_compliance_status": {"Not assessed", "Not Started", "In Progress", "Submitted", "Verified", "Not Applicable"},
    })
    if item.ctri_status == "Registered" and (not item.ctri_registration_number or not item.registration_date):
        raise HTTPException(status_code=422, detail="Registration status requires an identifier and registration date")
    _audit_mutation(db, trial_id, current_user, "UPDATE", "RegulatorySubmission", item.id)
    db.commit(); db.refresh(item)
    return RegulatoryResponse.model_validate(item)


@router.patch("/{trial_id}/deviations/{deviation_id}", response_model=DeviationResponse)
def update_deviation(trial_id: int, deviation_id: int, payload: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    item = db.query(ProtocolDeviation).filter_by(id=deviation_id, trial_id=trial_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Deviation not found")
    allowed = {"severity", "category", "description", "corrective_action", "preventive_action", "status", "resolved_date"}
    if set(payload) - allowed:
        raise HTTPException(status_code=422, detail="Unsupported deviation fields")
    _patch_fields(item, payload, allowed, {"status": {"Open", "Under Review", "Resolved", "Closed"}})
    _audit_mutation(db, trial_id, current_user, "UPDATE", "ProtocolDeviation", item.id)
    db.commit(); db.refresh(item)
    return DeviationResponse.model_validate(item)


@router.patch("/{trial_id}/adverse-events/{event_id}", response_model=AdverseEventResponse)
def update_adverse_event(trial_id: int, event_id: int, payload: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    item = db.query(AdverseEvent).filter_by(id=event_id, trial_id=trial_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Adverse event not found")
    allowed = {"seriousness_criteria", "severity", "resolution_date", "causality_assessment", "outcome", "action_taken_with_study_drug", "reported_to_ethics", "reported_to_cdsco", "status"}
    if set(payload) - allowed:
        raise HTTPException(status_code=422, detail="Unsupported adverse-event fields")
    _patch_fields(item, payload, allowed, {"status": {"Open", "Under Review", "Follow-up Required", "Resolved", "Closed"}})
    _audit_mutation(db, trial_id, current_user, "UPDATE", "AdverseEvent", item.id)
    db.commit(); db.refresh(item)
    return AdverseEventResponse.model_validate(item)


@router.post("/{trial_id}/documents", response_model=TrialDocumentResponse, status_code=201)
def upload_trial_document(
    trial_id: int,
    title: str = Form(..., min_length=1, max_length=200),
    document_type: str = Form(...),
    site_id: Optional[int] = Form(default=None),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_trial_writer(db, trial_id, current_user)
    valid_types = {
        "Protocol", "Protocol Amendment", "Investigator Brochure", "Ethics Document",
        "Regulatory Document", "CTRI Document", "NDCT Document", "Participant Information Sheet",
        "Informed Consent Form", "Safety Report", "AE/SAE Document", "Site Document", "Other Trial Document",
    }
    if document_type not in valid_types:
        raise HTTPException(status_code=422, detail="Unsupported trial document category")
    if site_id is not None and db.query(ResearchSite).filter_by(id=site_id, trial_id=trial_id).first() is None:
        raise HTTPException(status_code=422, detail="Research site does not belong to this trial")

    from app.services.document_storage import document_storage
    from app.services.report_text_extractor import extract_report_text, validate_extracted_text
    file_type = document_storage.validate_file(file.filename or "", file.content_type or "")
    filename = document_storage.build_filename(file_type)
    storage_path = None
    try:
        storage_path, file_size = document_storage.save(f"trials/{trial_id}", filename, file.file)
        extracted_text = extract_report_text(storage_path, file_type)
        text_ok = validate_extracted_text(extracted_text)
        record = TrialDocument(
            trial_id=trial_id,
            site_id=site_id,
            title=title.strip(),
            document_type=document_type,
            file_path=storage_path,
            file_type=file_type,
            file_size=file_size,
            extracted_text=extracted_text if text_ok else None,
            processing_status="completed" if text_ok else "failed",
            ocr_status="completed" if text_ok else "failed",
            ai_analysis_status="not_requested",
            uploaded_by_user_id=current_user.id,
        )
        db.add(record)
        db.flush()
        db.add(TrialAuditEvent(
            trial_id=trial_id, user_id=current_user.id, action="UPLOAD_TRIAL_DOCUMENT",
            entity_type="TrialDocument", entity_id=str(record.id),
            details=f"{document_type}: extraction {'succeeded' if text_ok else 'failed'}",
        ))
        db.commit()
        db.refresh(record)
        return TrialDocumentResponse.model_validate(record)
    except Exception:
        db.rollback()
        if storage_path:
            document_storage.delete(storage_path)
        raise


@router.get("/{trial_id}/documents", response_model=List[TrialDocumentResponse])
def list_trial_documents(trial_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_trial_writer(db, trial_id, current_user)
    documents = db.query(TrialDocument).filter_by(trial_id=trial_id).order_by(TrialDocument.created_at.desc()).all()
    return [TrialDocumentResponse.model_validate(item) for item in documents]


@router.post("/{trial_id}/documents/{document_id}/questions", response_model=TrialDocumentAnswer)
def ask_trial_document(trial_id: int, document_id: int, payload: TrialDocumentQuestion, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Enforce trial ownership before fetching document content.
    _require_trial_writer(db, trial_id, current_user)
    document = db.query(TrialDocument).filter_by(id=document_id, trial_id=trial_id).first()
    if document is None:
        raise HTTPException(status_code=404, detail="Trial document not found")
    from app.services.report_text_extractor import validate_extracted_text
    if document.processing_status != "completed" or not validate_extracted_text(document.extracted_text or ""):
        raise HTTPException(status_code=422, detail="Unable to reliably read this document. Please upload a clearer image or PDF.")
    from app.services.medical_knowledge_service import query_document_locally
    answer = query_document_locally(document.extracted_text, payload.question)
    return TrialDocumentAnswer(answer=answer, document_id=document.id, source="authorized_trial_document_text")
