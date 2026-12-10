import json
import logging
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.clinical_trial import (
    AdverseEvent,
    ClinicalTrial,
    EthicsSubmission,
    ProtocolDeviation,
    RegulatorySubmission,
    ResearchSite,
    TrialAuditEvent,
    TrialDocument,
    TrialMilestone,
    TrialParticipant,
    TrialProtocol,
    TrialVisit,
)
from app.models.user import User, UserRole
from app.schemas.ai_assistant import SAFETY_NOTICE
from app.schemas.clinical_trial import (
    AdverseEventCreate,
    AdverseEventResponse,
    DeviationCreate,
    DeviationResponse,
    EthicsResponse,
    ParticipantCreate,
    ParticipantResponse,
    ProtocolResponse,
    RegulatoryResponse,
    ResearchAIQueryRequest,
    ResearchAIQueryResponse,
    SiteCreate,
    SiteResponse,
    TrialCreate,
    TrialDashboardKPIs,
    TrialDetailResponse,
    TrialSummaryResponse,
    TrialUpdate,
    VisitCreate,
    VisitResponse,
)
from app.services.ai_provider import ensure_disclaimer, get_ai_provider

logger = logging.getLogger(__name__)

CTMS_DISCLAIMER = (
    "Velora CTMS is a GCP-oriented research management and tracking system. "
    "It supports CDISC-oriented data collection, CTRI tracking, and NDCT Rules 2019 compliance workflows. "
    "This platform does not constitute official certification or statutory regulatory approval."
)


def seed_demo_trial_if_needed(db: Session, user_id: Optional[int] = None) -> ClinicalTrial:
    existing = db.query(ClinicalTrial).filter(ClinicalTrial.trial_id == "AIIA-AYU-2026-001").first()
    if existing:
        return existing

    today = date.today()
    trial = ClinicalTrial(
        trial_id="AIIA-AYU-2026-001",
        title="Multicenter Evaluation of Standardized Ayurvedic Rasayana and Ashwagandha in Chronic Fatigue and Stress Resilience",
        acronym="AIIA-STRESS-RESILIENCE",
        objectives="To evaluate the clinical efficacy, immunomodulatory biomarkers, and safety profile of standardized classical Rasayana formulations in adults experiencing chronic stress-induced fatigue.",
        study_phase="Phase II",
        sponsor="All India Institute of Ayurveda (AIIA) / Ministry of Ayush",
        principal_investigator="Prof. Dr. Tanuja Nesari, MD (Ayu), PhD",
        pi_user_id=user_id,
        intervention_type="Ayurvedic Formulation",
        intervention_details="Standardized Ashwagandha Ghanavati (500mg BID) + Brahma Rasayana (10g OM) vs Standard Care comparator for 12 weeks.",
        eligibility_criteria="Adults aged 21-60 with self-reported chronic fatigue score >= 45 on the Chalder Fatigue Scale; excluded: active autoimmune conditions, uncontrolled diabetes.",
        target_sample_size=120,
        enrolled_count=78,
        study_duration_months=12,
        start_date=today - timedelta(days=90),
        expected_end_date=today + timedelta(days=275),
        status="Recruiting",
        is_demo=True,
    )
    db.add(trial)
    db.flush()

    # Protocol
    protocol = TrialProtocol(
        trial_id=trial.id,
        version="2.1",
        amendment_number=1,
        primary_endpoints="Statistically significant improvement in PSS-10 (Perceived Stress Scale) and Chalder Fatigue Scale at Week 12 relative to baseline.",
        secondary_endpoints="Salivary cortisol levels, Natural Killer (NK) cell activity, Quality of Life (WHO-QOL-BREF), safety labs (LFT, RFT).",
        visit_schedule=json.dumps([
            {"visit": "Screening", "day": -7, "tests": ["Informed Consent", "Eligibility", "Baseline Labs"]},
            {"visit": "Day 1 (Randomization)", "day": 1, "tests": ["Dispensation", "Vitals", "PSS-10"]},
            {"visit": "Week 4", "day": 28, "tests": ["Compliance Check", "Adverse Event Review", "Vitals"]},
            {"visit": "Week 8", "day": 56, "tests": ["Intermediate Labs", "Fatigue Assessment"]},
            {"visit": "Week 12 (Closeout)", "day": 84, "tests": ["Final Labs", "QoL Evaluation", "Drug Return"]},
        ]),
        approval_status="Approved by IEC",
        effective_date=today - timedelta(days=85),
    )
    db.add(protocol)

    # Research Sites
    site1 = ResearchSite(
        trial_id=trial.id,
        site_code="SITE-01-AIIA",
        facility_name="All India Institute of Ayurveda - Clinical Trial Center",
        organization="AIIA New Delhi",
        city="New Delhi",
        state="Delhi",
        investigator_name="Dr. Tanuja Nesari",
        coordinator_name="Dr. Alka Kapoor",
        target_participants=60,
        enrolled_participants=42,
        status="Active",
    )
    site2 = ResearchSite(
        trial_id=trial.id,
        site_code="SITE-02-NIA",
        facility_name="National Institute of Ayurveda Hospital",
        organization="NIA Jaipur",
        city="Jaipur",
        state="Rajasthan",
        investigator_name="Dr. Sanjeev Sharma",
        coordinator_name="Dr. Rajesh Meena",
        target_participants=60,
        enrolled_participants=36,
        status="Active",
    )
    db.add(site1)
    db.add(site2)
    db.flush()

    # Participants
    for i in range(1, 6):
        subj = TrialParticipant(
            trial_id=trial.id,
            site_id=site1.id,
            subject_id=f"SUBJ-AIIA-{i:03d}",
            screening_date=today - timedelta(days=60 - (i * 10)),
            consent_obtained=True,
            consent_date=today - timedelta(days=60 - (i * 10)),
            randomization_group="Arm A: Standardized Rasayana" if i % 2 == 1 else "Arm B: Standard Integrative Care",
            screening_status="Eligible",
            study_status="Active" if i <= 4 else "Completed",
            is_demo=True,
        )
        db.add(subj)
        db.flush()

        # Visits
        db.add(TrialVisit(
            participant_id=subj.id,
            trial_id=trial.id,
            visit_name="Baseline / Screening",
            visit_number=1,
            planned_date=today - timedelta(days=50),
            actual_date=today - timedelta(days=50),
            status="Completed",
            crf_status="Verified",
            clinical_notes="Patient met all inclusion criteria. Written informed consent signed.",
        ))
        db.add(TrialVisit(
            participant_id=subj.id,
            trial_id=trial.id,
            visit_name="Week 4 Assessment",
            visit_number=2,
            planned_date=today - timedelta(days=22),
            actual_date=today - timedelta(days=21),
            status="Completed",
            crf_status="Verified",
            clinical_notes="Good drug compliance (>92%). No gastrointestinal complaints reported.",
        ))
        db.add(TrialVisit(
            participant_id=subj.id,
            trial_id=trial.id,
            visit_name="Week 8 Assessment",
            visit_number=3,
            planned_date=today + timedelta(days=6),
            actual_date=None,
            status="Scheduled",
            crf_status="Pending",
            clinical_notes="Scheduled routine visit.",
        ))

    # Protocol Deviations
    dev = ProtocolDeviation(
        trial_id=trial.id,
        site_id=site1.id,
        deviation_code="DEV-2026-001",
        category="Visit Window Exceeded",
        severity="Minor",
        description="Participant SUBJ-AIIA-003 completed Week 4 visit on Day 34 instead of Day 28 (+/- 3 days window) due to severe family bereavement.",
        identified_date=today - timedelta(days=15),
        corrective_action="Investigator verified safety parameters and reminded participant about follow-up window.",
        preventive_action="Research coordinator scheduled automated SMS and telephone reminder 3 days prior.",
        status="Resolved",
        resolved_date=today - timedelta(days=12),
    )
    db.add(dev)

    # Ethics Submission
    ethics = EthicsSubmission(
        trial_id=trial.id,
        committee_name="Institutional Ethics Committee, All India Institute of Ayurveda",
        submission_number="AIIA/IEC/2025/11/04",
        submitted_date=today - timedelta(days=120),
        status="Approved",
        approval_number="AIIA-IEC-APP-2026-018",
        approval_date=today - timedelta(days=95),
        valid_until=today + timedelta(days=270),
        review_comments="Protocol version 2.1 approved. Safety reporting protocol aligns with ICMR & GCP-Ayush guidelines.",
    )
    db.add(ethics)

    # Regulatory Submission (CTRI & NDCT 2019)
    reg = RegulatorySubmission(
        trial_id=trial.id,
        ctri_registration_number="CTRI/2026/02/094821",
        ctri_status="Registered",
        submission_date=today - timedelta(days=110),
        registration_date=today - timedelta(days=92),
        ndct_compliance_status="Compliant",
        ndct_checklist_summary=json.dumps([
            {"item": "Form CT-06 Application", "status": "Compliant"},
            {"item": "Investigator Brochure v2.0", "status": "Compliant"},
            {"item": "IEC Full Approval on Record", "status": "Compliant"},
            {"item": "GCP Training Certification of Investigators", "status": "Compliant"},
            {"item": "Patient Information Sheet in Hindi & English", "status": "Compliant"},
        ]),
        annual_report_due_date=today + timedelta(days=273),
        regulatory_notes="Registered on Clinical Trials Registry - India (CTRI). Monitored under New Drugs and Clinical Trials Rules 2019 guidelines for Ayush formulations.",
    )
    db.add(reg)

    # Adverse Event
    first_part = db.query(TrialParticipant).filter(TrialParticipant.trial_id == trial.id).first()
    if first_part:
        ae = AdverseEvent(
            trial_id=trial.id,
            participant_id=first_part.id,
            ae_code="AE-2026-001",
            term="Transient mild epigastric fullness following morning decoction intake",
            is_serious=False,
            severity="Mild",
            onset_date=today - timedelta(days=18),
            resolution_date=today - timedelta(days=14),
            suspected_intervention="Brahma Rasayana",
            causality_assessment="Possible",
            outcome="Recovered/Resolved",
            action_taken_with_study_drug="Dose Not Changed (advised to consume with warm milk post meals)",
            reported_to_ethics=True,
            reported_to_cdsco=False,
            status="Resolved",
        )
        db.add(ae)

    # Milestone
    db.add(TrialMilestone(
        trial_id=trial.id,
        title="50% Enrollment Target Achieved",
        target_date=today - timedelta(days=10),
        completed_date=today - timedelta(days=8),
        status="Completed",
    ))
    db.add(TrialMilestone(
        trial_id=trial.id,
        title="Interim Safety Review by DSMB",
        target_date=today + timedelta(days=45),
        status="Pending",
    ))

    db.commit()
    db.refresh(trial)
    return trial


def list_trials(db: Session, current_user: User) -> List[TrialSummaryResponse]:
    seed_demo_trial_if_needed(db, current_user.id)
    query = db.query(ClinicalTrial)
    if current_user.role != UserRole.ADMIN:
        query = query.filter((ClinicalTrial.is_demo.is_(True)) | (ClinicalTrial.pi_user_id == current_user.id))
    trials = query.order_by(ClinicalTrial.created_at.desc()).all()
    return [
        TrialSummaryResponse(
            id=t.id,
            trial_id=t.trial_id,
            title=t.title,
            acronym=t.acronym,
            objectives=t.objectives,
            study_phase=t.study_phase,
            sponsor=t.sponsor,
            principal_investigator=t.principal_investigator,
            intervention_type=t.intervention_type,
            intervention_details=t.intervention_details,
            eligibility_criteria=t.eligibility_criteria,
            target_sample_size=t.target_sample_size,
            enrolled_count=_enrollment_count(db, t.id),
            study_duration_months=t.study_duration_months,
            start_date=t.start_date,
            expected_end_date=t.expected_end_date,
            status=t.status,
            is_demo=t.is_demo,
            created_at=t.created_at,
            updated_at=t.updated_at,
        )
        for t in trials
    ]


def get_trial_detail(db: Session, current_user: User, trial_id: int) -> TrialDetailResponse:
    trial = db.query(ClinicalTrial).filter(ClinicalTrial.id == trial_id).first()
    if not trial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Clinical trial not found",
        )

    return TrialDetailResponse(
        id=trial.id,
        trial_id=trial.trial_id,
        title=trial.title,
        acronym=trial.acronym,
        objectives=trial.objectives,
        study_phase=trial.study_phase,
        sponsor=trial.sponsor,
        principal_investigator=trial.principal_investigator,
        intervention_type=trial.intervention_type,
        intervention_details=trial.intervention_details,
        eligibility_criteria=trial.eligibility_criteria,
        target_sample_size=trial.target_sample_size,
        enrolled_count=_enrollment_count(db, trial.id),
        study_duration_months=trial.study_duration_months,
        start_date=trial.start_date,
        expected_end_date=trial.expected_end_date,
        status=trial.status,
        is_demo=trial.is_demo,
        created_at=trial.created_at,
        updated_at=trial.updated_at,
        protocols=[ProtocolResponse.model_validate(p) for p in trial.protocols],
        sites=[SiteResponse.model_validate(s) for s in trial.sites],
        deviations=[DeviationResponse.model_validate(d) for d in trial.deviations],
        ethics_submissions=[EthicsResponse.model_validate(e) for e in trial.ethics_submissions],
        regulatory_submissions=[RegulatoryResponse.model_validate(r) for r in trial.regulatory_submissions],
        adverse_events=[AdverseEventResponse.model_validate(a) for a in trial.adverse_events],
    )


def create_trial(db: Session, current_user: User, payload: TrialCreate) -> TrialSummaryResponse:
    if current_user.role not in (UserRole.ADMIN, UserRole.DOCTOR):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only researchers, clinicians, or administrators can register clinical trials",
        )

    # Demo trials are visible to every researcher. Only administrators may
    # create one; otherwise a doctor could bypass PI ownership by setting this
    # flag on a newly created trial.
    if payload.is_demo and current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators can create demo trials",
        )

    existing = db.query(ClinicalTrial).filter(ClinicalTrial.trial_id == payload.trial_id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Trial with this identifier already exists",
        )

    trial = ClinicalTrial(
        trial_id=payload.trial_id,
        title=payload.title,
        acronym=payload.acronym,
        objectives=payload.objectives,
        study_phase=payload.study_phase,
        sponsor=payload.sponsor,
        principal_investigator=payload.principal_investigator,
        pi_user_id=current_user.id,
        intervention_type=payload.intervention_type,
        intervention_details=payload.intervention_details,
        eligibility_criteria=payload.eligibility_criteria,
        target_sample_size=payload.target_sample_size,
        study_duration_months=payload.study_duration_months,
        start_date=payload.start_date,
        expected_end_date=payload.expected_end_date,
        status=payload.status,
        is_demo=payload.is_demo,
    )
    db.add(trial)
    db.flush()

    # Log audit event
    audit = TrialAuditEvent(
        trial_id=trial.id,
        user_id=current_user.id,
        action="CREATE_TRIAL",
        entity_type="ClinicalTrial",
        entity_id=trial.trial_id,
        details=f"Trial '{trial.title}' initiated by {current_user.full_name}",
    )
    db.add(audit)
    db.commit()
    db.refresh(trial)

    return TrialSummaryResponse.model_validate(trial)


def _enrollment_count(db: Session, trial_id: int) -> int:
    return db.query(TrialParticipant).filter(
        TrialParticipant.trial_id == trial_id,
        TrialParticipant.study_status.in_(("Enrolled", "Active", "Completed")),
    ).count()


def get_trial_kpis(db: Session, current_user: User, trial_id: int) -> TrialDashboardKPIs:
    trial = db.query(ClinicalTrial).filter(ClinicalTrial.id == trial_id).first()
    if not trial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Clinical trial not found",
        )

    total_target = trial.target_sample_size or 0
    total_enrolled = _enrollment_count(db, trial.id)
    recruitment_rate = round((total_enrolled / total_target) * 100, 1) if total_target > 0 else 0.0

    total_sites = len(trial.sites)
    active_sites = sum(1 for s in trial.sites if s.status == "Active")

    # Visits
    all_visits = (
        db.query(TrialVisit)
        .filter(TrialVisit.trial_id == trial.id)
        .all()
    )
    total_visits = len(all_visits)
    completed_visits = sum(1 for v in all_visits if v.status == "Completed")
    today = date.today()
    overdue_visits = sum(
        1 for v in all_visits
        if v.status == "Scheduled" and v.planned_date < today
    )

    # Deviations
    total_deviations = len(trial.deviations)
    open_deviations = sum(1 for d in trial.deviations if d.status == "Open")

    # Safety
    total_aes = len(trial.adverse_events)
    saes = sum(1 for a in trial.adverse_events if a.is_serious)

    ethics_status = trial.ethics_submissions[0].status if trial.ethics_submissions else "Pending"
    ctri_status = trial.regulatory_submissions[0].ctri_status if trial.regulatory_submissions else "Not Applied"

    # Report completeness from recorded CRF state only; no score is shown before visits exist.
    data_quality = (
        round(sum(1 for visit in all_visits if visit.crf_status.lower() == "verified") / total_visits * 100, 1)
        if total_visits else None
    )

    return TrialDashboardKPIs(
        trial_id=trial.trial_id,
        title=trial.title,
        phase=trial.study_phase,
        status=trial.status,
        total_target=total_target,
        total_enrolled=total_enrolled,
        recruitment_rate_percentage=recruitment_rate,
        total_sites=total_sites,
        active_sites=active_sites,
        total_visits=total_visits,
        completed_visits=completed_visits,
        overdue_visits=overdue_visits,
        total_deviations=total_deviations,
        open_deviations=open_deviations,
        total_adverse_events=total_aes,
        serious_adverse_events=saes,
        ethics_status=ethics_status,
        ctri_status=ctri_status,
        data_quality_score=data_quality,
        is_demo=trial.is_demo,
    )


def query_research_ai(
    db: Session,
    current_user: User,
    payload: ResearchAIQueryRequest,
) -> ResearchAIQueryResponse:
    trial = None
    if payload.trial_id:
        trial = db.query(ClinicalTrial).filter(ClinicalTrial.id == payload.trial_id).first()
    else:
        seed_demo_trial_if_needed(db, current_user.id)
        trial = db.query(ClinicalTrial).first()

    if not trial:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No clinical trial context available")
    if current_user.role != UserRole.ADMIN and not trial.is_demo and trial.pi_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="This trial is not assigned to your account")

    db.add(TrialAuditEvent(
        trial_id=trial.id,
        user_id=current_user.id,
        action="RESEARCH_AI_QUERY",
        entity_type="ClinicalTrial",
        entity_id=str(trial.id),
        details="Research AI accessed structured trial data",
    ))
    db.commit()

    # Authoritative trial facts for grounding
    open_devs = [f"{d.deviation_code} ({d.category}: {d.description[:60]}...)" for d in trial.deviations if d.status == "Open"]
    aes = [f"{a.ae_code}: {a.term} (Severity: {a.severity}, Causality: {a.causality_assessment})" for a in trial.adverse_events]
    ethics = trial.ethics_submissions[0] if trial.ethics_submissions else None
    reg = trial.regulatory_submissions[0] if trial.regulatory_submissions else None
    total_enrolled = _enrollment_count(db, trial.id)
    total_target = trial.target_sample_size or 0

    trial_context = (
        f"Trial ID: {trial.trial_id}\n"
        f"Title: {trial.title}\n"
        f"Phase: {trial.study_phase}\n"
        f"Sponsor: {trial.sponsor}\n"
        f"PI: {trial.principal_investigator}\n"
        f"Intervention: {trial.intervention_type} ({trial.intervention_details or 'N/A'})\n"
        f"Enrolled Participants: {total_enrolled} out of {total_target or 'target not recorded'}\n"
        f"Status: {trial.status}\n"
        f"Ethics Committee: {ethics.committee_name if ethics else 'N/A'} (Status: {ethics.status if ethics else 'None'})\n"
        f"CTRI Registration: {reg.ctri_registration_number if reg else 'None'} (Status: {reg.ctri_status if reg else 'None'})\n"
        f"Unresolved Deviations: {', '.join(open_devs) if open_devs else 'None (all resolved)'}\n"
        f"Reported Adverse Events: {', '.join(aes) if aes else 'None reported'}\n"
        f"Demo Data Notice: {'Yes, DEMO DATA' if trial.is_demo else 'Real study'}"
    )

    q_lower = payload.question.lower()
    # Accurate, deterministic answers for key audit queries
    if "summarize" in q_lower or "summary" in q_lower:
        direct_text = (
            f"**Clinical Trial Summary for {trial.trial_id}**\n\n"
            f"• **Title**: {trial.title}\n"
            f"• **Phase & Sponsor**: {trial.study_phase} sponsored by {trial.sponsor}\n"
            f"• **Principal Investigator**: {trial.principal_investigator}\n"
            f"• **Intervention**: {trial.intervention_type}\n"
            f"• **Recruitment Status**: {total_enrolled}/{total_target or 'target not recorded'} participants enrolled ({trial.status})\n"
            f"• **Ethics & Regulatory**: Ethics status: {ethics.status if ethics else 'Not submitted'}, CTRI status: {reg.ctri_status if reg else 'Not applied'} ({reg.ctri_registration_number if reg and reg.ctri_registration_number else 'no registration number recorded'})."
        )
    elif "enrolled" in q_lower or "participants" in q_lower:
        direct_text = (
            f"Currently, **{total_enrolled} participants** are enrolled "
            + (f"out of the recorded target sample size of **{total_target}** ({round((total_enrolled / total_target) * 100, 1)}% recruitment progress) " if total_target else "(no target sample size is recorded) ")
            + f"across {len(trial.sites)} research site(s)."
        )
    elif "deviation" in q_lower:
        if open_devs:
            dev_lines = "\n".join(f"- {d}" for d in open_devs)
            direct_text = f"There are **{len(open_devs)} unresolved protocol deviation(s)** on file:\n{dev_lines}"
        else:
            direct_text = "No unresolved protocol deviations are recorded for this clinical trial."
    elif "adverse" in q_lower or "safety" in q_lower:
        if aes:
            ae_lines = "\n".join(f"- {a}" for a in aes)
            sae_count = sum(1 for event in trial.adverse_events if event.is_serious)
            direct_text = f"Safety log recorded **{len(trial.adverse_events)} adverse event(s)**:\n{ae_lines}\n\nSerious adverse events recorded: {sae_count}."
        else:
            direct_text = "No adverse events have been reported for this trial to date."
    elif "overdue" in q_lower and "visit" in q_lower:
        overdue = db.query(TrialVisit).filter(
            TrialVisit.trial_id == trial.id,
            TrialVisit.status == "Scheduled",
            TrialVisit.planned_date < date.today(),
        ).order_by(TrialVisit.planned_date).all()
        direct_text = (f"{len(overdue)} overdue visit(s) are recorded." + ("\n" + "\n".join(f"- {v.visit_name} for {v.participant.subject_id}, scheduled {v.planned_date.isoformat()}" for v in overdue) if overdue else ""))
    elif "ethic" in q_lower and ("pending" in q_lower or "item" in q_lower):
        pending = [e for e in trial.ethics_submissions if e.status not in ("Approved", "Rejected", "Expired")]
        direct_text = ("Pending ethics items: " + "; ".join(f"{e.submission_number} ({e.status})" for e in pending)) if pending else "No pending ethics items are recorded."
    elif "protocol" in q_lower:
        latest = max(trial.protocols, key=lambda p: p.created_at) if trial.protocols else None
        direct_text = (f"Latest recorded protocol version: {latest.version}. Primary endpoints: {latest.primary_endpoints}" if latest else "No protocol version is recorded in the authorized trial data.")
    elif "regulatory" in q_lower and "document" in q_lower:
        records = trial.regulatory_submissions
        direct_text = ("Regulatory status on record: " + "; ".join(f"CTRI {r.ctri_status}, NDCT checklist {r.ndct_compliance_status}" for r in records)) if records else "No regulatory submission record is available in the authorized trial data."
    elif "regulatory" in q_lower or "ctri" in q_lower:
        direct_text = (
            f"**Regulatory Status for {trial.trial_id}**:\n"
            f"• CTRI Number: {reg.ctri_registration_number if reg else 'Not assigned'}\n"
            f"• Registration Status: {reg.ctri_status if reg else 'Not applied'}\n"
            f"• NDCT 2019 Tracking: {reg.ndct_compliance_status if reg else 'Not assessed'}\n"
            f"• Annual Report Deadline: {reg.annual_report_due_date.isoformat() if reg and reg.annual_report_due_date else 'Not recorded'}"
        )
    else:
        # Pass to external AI provider with strict grounding
        prompt = (
            "You are Velora Health's GCP-compliant Clinical Research AI Assistant.\n"
            "Answer the researcher's query accurately using ONLY the grounded clinical trial context provided below.\n"
            "STRICT RULES:\n"
            "1. If the requested information is absent or not mentioned, state: 'That information is not documented in this trial record.'\n"
            "2. Never fabricate participant data or approval numbers.\n"
            "3. State clearly if this is DEMO DATA.\n\n"
            f"Trial Context:\n{trial_context}\n\n"
            f"Researcher Question: {payload.question}"
        )
        try:
            provider = get_ai_provider()
            direct_text = ensure_disclaimer(provider.generate(prompt))
        except Exception:
            direct_text = (
                "That information is not documented in the structured trial record. "
                "Research AI could not assess this unsupported question, so no answer was generated."
            )

    if trial.is_demo:
        direct_text = "DEMO DATA — " + direct_text

    return ResearchAIQueryResponse(
        message=direct_text,
        provider="Velora Clinical Research Grounded AI",
        source="velora_ctms_knowledge",
        safety_notice=SAFETY_NOTICE,
        created_at=datetime.utcnow().isoformat(),
    )
