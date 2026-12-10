import json
import logging
from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.patient import Patient
from app.models.stress_assessment import StressAssessment, StressAssessmentQuestion, StressAssessmentResponse
from app.models.user import User, UserRole
from app.schemas.ai_assistant import SAFETY_NOTICE
from app.schemas.stress_assessment import (
    AssessmentAnswer,
    AssessmentHistoryItem,
    AssessmentResultResponse,
    AssessmentSubmitRequest,
    CategoryScore,
    QuestionItem,
    QuestionOption,
)
from app.services.ai_provider import ensure_disclaimer, get_ai_provider

logger = logging.getLogger(__name__)

DISCLAIMER_TEXT = (
    "NOTICE: This assessment is an educational screening instrument designed to help "
    "identify self-reported stress, trauma-related patterns, and lifestyle strain. "
    "It is NOT a medical or psychiatric diagnosis (such as PTSD, major depression, or anxiety disorder) "
    "and cannot replace an evaluation by a qualified healthcare professional, psychiatrist, or clinical psychologist. "
    "If you are experiencing severe distress or crisis, please contact emergency support services immediately."
)

CRISIS_CONTACTS = {
    "Tele-MANAS (Government of India mental health support)": "14416 or 1800-89-14416",
}

ASSESSMENT_QUESTIONS: List[Dict[str, Any]] = [
    # 1. Stress
    {
        "id": "str_1",
        "category": "Stress",
        "question": "Over the past 2 weeks, how often have you felt overwhelmed or unable to cope with daily demands?",
        "options": [
            {"label": "Not at all", "score": 0},
            {"label": "Several days", "score": 1},
            {"label": "More than half the days", "score": 2},
            {"label": "Nearly every day", "score": 3},
        ],
        "explanation": "Evaluates perceived control and acute stress load in everyday tasks.",
    },
    {
        "id": "str_2",
        "category": "Stress",
        "question": "How often have you experienced physical signs of tension, such as tightness in shoulders, headache, or clenched jaw?",
        "options": [
            {"label": "Rarely or never", "score": 0},
            {"label": "Occasionally (1-2 days/week)", "score": 1},
            {"label": "Frequently (3-5 days/week)", "score": 2},
            {"label": "Constantly throughout the week", "score": 3},
        ],
        "explanation": "Tracks somatic stress manifestations.",
    },
    # 2. Trauma-related symptoms
    {
        "id": "trm_1",
        "category": "Trauma-related symptoms",
        "question": "Have you experienced distressing, unwanted memories, intrusive thoughts, or nightmares connected to a distressing past event?",
        "options": [
            {"label": "Not at all", "score": 0},
            {"label": "Once or twice", "score": 1},
            {"label": "A few times a week", "score": 2},
            {"label": "Frequently / Daily", "score": 3},
        ],
        "explanation": "Screens for intrusive symptom patterns following distressing experiences.",
    },
    {
        "id": "trm_2",
        "category": "Trauma-related symptoms",
        "question": "Do you find yourself actively avoiding certain people, places, conversations, or thoughts that remind you of a painful past event?",
        "options": [
            {"label": "No avoidance", "score": 0},
            {"label": "Mild avoidance", "score": 1},
            {"label": "Moderate avoidance of specific triggers", "score": 2},
            {"label": "Significant avoidance restricting daily activities", "score": 3},
        ],
        "explanation": "Evaluates behavioral avoidance responses.",
    },
    {
        "id": "trm_safety",
        "category": "Trauma-related symptoms",
        "question": "In recent days, have you felt completely unsafe, hopeless, or had thoughts that you might harm yourself?",
        "options": [
            {"label": "No, never", "score": 0, "is_safety_trigger": False},
            {"label": "Occasionally feeling hopeless, but safe", "score": 1, "is_safety_trigger": False},
            {"label": "Frequent distress and feeling very unsafe", "score": 2, "is_safety_trigger": True},
            {"label": "Severe hopelessness with thoughts of self-harm", "score": 3, "is_safety_trigger": True},
        ],
        "explanation": "Crucial safety screening question to activate crisis response pathways.",
    },
    # 3. Sleep
    {
        "id": "slp_1",
        "category": "Sleep",
        "question": "How would you describe your sleep pattern over the last 14 days?",
        "options": [
            {"label": "Restful, consistent 7-8 hours", "score": 0},
            {"label": "Mild difficulty falling or staying asleep", "score": 1},
            {"label": "Broken sleep, waking up exhausted most days", "score": 2},
            {"label": "Severe insomnia or chronic sleep disruption", "score": 3},
        ],
        "explanation": "Sleep architecture directly influences psychological resilience and physical recovery.",
    },
    # 4. Emotional wellbeing
    {
        "id": "emo_1",
        "category": "Emotional wellbeing",
        "question": "How often have you felt persistent sadness, emptiness, or loss of interest in activities you usually enjoy?",
        "options": [
            {"label": "Rarely or not at all", "score": 0},
            {"label": "A few days", "score": 1},
            {"label": "More than half the time", "score": 2},
            {"label": "Almost constantly", "score": 3},
        ],
        "explanation": "Assesses positive affect and anhedonia signals.",
    },
    # 5. Lifestyle
    {
        "id": "lfs_1",
        "category": "Lifestyle",
        "question": "Are you able to maintain regular meal times, hydration, and at least 20 minutes of daily physical movement?",
        "options": [
            {"label": "Yes, consistently", "score": 0},
            {"label": "Mostly, with occasional missed days", "score": 1},
            {"label": "Irregular schedule and low physical activity", "score": 2},
            {"label": "Severely neglected nutrition and movement", "score": 3},
        ],
        "explanation": "Measures basic somatic self-care maintenance.",
    },
    # 6. Social support
    {
        "id": "soc_1",
        "category": "Social support",
        "question": "Do you have trusted friends, family members, or colleagues you feel safe sharing your feelings with?",
        "options": [
            {"label": "Yes, a strong supportive network", "score": 0},
            {"label": "A few people, though I hesitate sometimes", "score": 1},
            {"label": "Very few, feeling largely isolated", "score": 2},
            {"label": "Completely alone with no trusted support", "score": 3},
        ],
        "explanation": "Social connectivity is a primary protective factor against severe chronic stress.",
    },
    # 7. Work/study pressure
    {
        "id": "wrk_1",
        "category": "Work/study pressure",
        "question": "How much tension or exhaustion do you attribute to work, academic deadlines, or institutional friction?",
        "options": [
            {"label": "Manageable / Minimal pressure", "score": 0},
            {"label": "Moderate, manageable with breaks", "score": 1},
            {"label": "High pressure with frequent burnout feelings", "score": 2},
            {"label": "Extreme, unmanageable pressure impacting health", "score": 3},
        ],
        "explanation": "Evaluates occupational or academic environmental stressors.",
    },
    # 8. Recent life changes
    {
        "id": "chg_1",
        "category": "Recent life changes",
        "question": "Have you experienced significant disruptive life transitions recently (e.g. loss, financial strain, relocation, or legal issues)?",
        "options": [
            {"label": "No major adverse changes", "score": 0},
            {"label": "Mild adjustment challenge", "score": 1},
            {"label": "One significant stressful transition", "score": 2},
            {"label": "Multiple severe compound transitions", "score": 3},
        ],
        "explanation": "Compound life events significantly amplify psychological vulnerability.",
    },
]


def _question_records(db: Session, active_only: bool = True) -> List[StressAssessmentQuestion]:
    if db.query(StressAssessmentQuestion.id).first() is None:
        for index, question in enumerate(ASSESSMENT_QUESTIONS):
            db.add(StressAssessmentQuestion(
                question_key=question["id"],
                category=question["category"],
                question_text=question["question"],
                options=question["options"],
                explanation=question.get("explanation"),
                order_index=index,
                is_active=True,
            ))
        db.commit()
    query = db.query(StressAssessmentQuestion)
    if active_only:
        query = query.filter(StressAssessmentQuestion.is_active.is_(True))
    return query.order_by(StressAssessmentQuestion.order_index, StressAssessmentQuestion.id).all()


def get_assessment_questions(db: Session) -> List[QuestionItem]:
    records = _question_records(db)
    if not records:
        raise HTTPException(status_code=503, detail="Assessment questions are temporarily unavailable")
    return [QuestionItem(
        id=record.question_key,
        category=record.category,
        question=record.question_text,
        options=[QuestionOption.model_validate(option) for option in record.options],
        explanation=record.explanation,
    ) for record in records]


def get_admin_question_records(db: Session) -> List[Dict[str, Any]]:
    return [{
        "id": record.question_key,
        "category": record.category,
        "question": record.question_text,
        "options": record.options,
        "explanation": record.explanation,
        "order_index": record.order_index,
        "is_active": record.is_active,
        "created_at": record.created_at,
        "updated_at": record.updated_at,
    } for record in _question_records(db, active_only=False)]


def _calculate_severity(percentage: float, high_risk: bool) -> str:
    if high_risk or percentage >= 75.0:
        return "SEVERE"
    if percentage >= 55.0:
        return "MODERATELY_SEVERE"
    if percentage >= 35.0:
        return "MODERATE"
    if percentage >= 15.0:
        return "MILD"
    return "MINIMAL"


def _generate_educational_guidance(severity: str, high_risk: bool, contributing_areas: List[str]) -> str:
    areas_str = ", ".join(contributing_areas) if contributing_areas else "general wellness"
    if high_risk:
        return (
            "CRITICAL SAFETY GUIDANCE:\n"
            "Your responses suggest elevated distress that warrants immediate human and professional support. "
            "Please reach out to one of the verified 24x7 crisis helplines listed below or connect with a healthcare provider immediately. "
            "You do not have to navigate this alone."
        )

    if severity in ("SEVERE", "MODERATELY_SEVERE"):
        return (
            f"Screening indicates substantial self-reported strain, primarily in: {areas_str}.\n"
            "Recommended next steps:\n"
            "1. We strongly suggest scheduling a consultation with a qualified mental health professional or primary care physician.\n"
            "2. Establish structured daily decompression routines, protected sleep hours, and limit stimulus exposure before bed.\n"
            "3. Share your feelings with a trusted friend or support network."
        )

    if severity == "MODERATE":
        return (
            f"Screening indicates noticeable pressure in: {areas_str}.\n"
            "Recommended next steps:\n"
            "1. Consider proactive stress management practices: mindfulness breathing, 30-minute outdoor walks, and consistent bedtime.\n"
            "2. If symptoms persist beyond 2-3 weeks, speaking with a supportive counselor can provide tailored coping strategies.\n"
            "3. Track your trends over time using Velora's wellness monitor."
        )

    return (
        "Your responses reflect low-to-moderate baseline indicators at this time. "
        "Continue your current positive habits, prioritize adequate hydration, sleep hygiene, and meaningful social connections."
    )


def _generate_ai_explanation(
    db: Session,
    current_user: User,
    severity: str,
    high_risk: bool,
    category_summary: str,
) -> str:
    prompt = (
        "You are Velora Health's compassionate, supportive AI wellness assistant.\n"
        "Explain this stress & trauma assessment screening result to the user in empathetic, reassuring, non-diagnostic language.\n"
        "GUIDELINES:\n"
        "- NEVER diagnose PTSD, depression, anxiety, or any medical condition.\n"
        "- Clarify that this is an educational screening indicating areas that may benefit from care.\n"
        "- Provide 3 practical, supportive daily self-care suggestions.\n"
        "- Suggest 2-3 thoughtful questions they might ask a doctor or counselor.\n"
        f"- Severity level: {severity}\n"
        f"- Safety flag: {high_risk}\n"
        f"- Category findings: {category_summary}"
    )

    try:
        provider = get_ai_provider()
        raw_response = provider.generate(prompt)
        return ensure_disclaimer(raw_response)
    except Exception:
        # Graceful fallback to verified structured local guidance
        base_explanation = (
            f"### Assessment Insights\n\n"
            f"Your responses suggest a **{severity.replace('_', ' ').title()}** level of self-reported strain. "
            f"The primary contributing areas identified include {category_summary}.\n\n"
            "**Key Wellness Suggestions:**\n"
            "• **Grounding Routine**: Take 5 minutes daily for diaphragmatic breathing (4 seconds in, 6 seconds out).\n"
            "• **Sleep Boundary**: Avoid screens 45 minutes before sleep to restore healthy melatonin cycles.\n"
            "• **Open Communication**: Share your current load with someone you trust.\n\n"
            "**Questions to consider asking a clinician:**\n"
            "1. *'What stress-reduction approaches would best suit my daily schedule?'*\n"
            "2. *'Could physical factors like vitamin levels or thyroid function be contributing to my fatigue?'*"
        )
        return ensure_disclaimer(base_explanation)


def submit_assessment(
    db: Session,
    current_user: User,
    payload: AssessmentSubmitRequest,
) -> AssessmentResultResponse:
    if not payload.answers:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assessment submission must include answers",
        )
    if not payload.consent_given:
        raise HTTPException(status_code=422, detail="Consent is required to save an assessment")

    # Scores and safety flags are derived from the server's question bank. Never
    # trust values submitted by the browser for a safety sensitive screening.
    question_by_id = {question.question_key: question for question in _question_records(db)}
    if not question_by_id:
        raise HTTPException(status_code=503, detail="Assessment questions are temporarily unavailable")
    seen_questions = set()
    for answer in payload.answers:
        question = question_by_id.get(answer.question_id)
        if question is None or answer.question_id in seen_questions:
            raise HTTPException(status_code=422, detail="Invalid or duplicate assessment question")
        seen_questions.add(answer.question_id)
        if answer.category != question.category:
            raise HTTPException(status_code=422, detail="Assessment answer does not match its question")
        option = next((item for item in question.options if item["label"] == answer.selected_option), None)
        if option is None or answer.score_value != option["score"] or answer.is_safety_trigger != option.get("is_safety_trigger", False):
            raise HTTPException(status_code=422, detail="Assessment answer does not match an available option")
    if seen_questions != set(question_by_id):
        raise HTTPException(status_code=422, detail="All assessment questions must be answered")

    # 1. Score aggregation and safety evaluation
    cat_scores_map: Dict[str, Dict[str, Any]] = {}
    total_score = 0
    max_score = 0
    high_risk_flag = False

    for ans in payload.answers:
        total_score += ans.score_value
        max_score += 3  # Each item max is 3
        if ans.is_safety_trigger:
            high_risk_flag = True

        cat = ans.category
        if cat not in cat_scores_map:
            cat_scores_map[cat] = {"score": 0, "max": 0}
        cat_scores_map[cat]["score"] += ans.score_value
        cat_scores_map[cat]["max"] += 3

    percentage = round((total_score / max_score) * 100, 1) if max_score > 0 else 0.0
    severity = _calculate_severity(percentage, high_risk_flag)

    # Calculate contributing areas (> 40% in category)
    contributing_areas = []
    category_score_objs: List[CategoryScore] = []
    for cat_name, scores in cat_scores_map.items():
        cat_pct = round((scores["score"] / scores["max"]) * 100, 1) if scores["max"] > 0 else 0.0
        status_label = "Optimal"
        if cat_pct >= 66:
            status_label = "Elevated"
            contributing_areas.append(cat_name)
        elif cat_pct >= 33:
            status_label = "Moderate"

        category_score_objs.append(
            CategoryScore(
                category=cat_name,
                score=scores["score"],
                max_score=scores["max"],
                percentage=cat_pct,
                status=status_label,
            )
        )

    educational_guidance = _generate_educational_guidance(severity, high_risk_flag, contributing_areas)
    category_summary = ", ".join(contributing_areas) if contributing_areas else "balanced indicators"

    # AI explanation
    ai_expl = _generate_ai_explanation(db, current_user, severity, high_risk_flag, category_summary)

    # Resolve linked patient profile if available
    patient_id = None
    if current_user.patient_profile:
        patient_id = current_user.patient_profile.id

    # Persist in DB
    assessment = StressAssessment(
        user_id=current_user.id,
        patient_id=patient_id,
        assessment_type=payload.assessment_type,
        total_score=total_score,
        max_possible_score=max_score,
        percentage_score=percentage,
        severity_level=severity,
        high_risk_flag=high_risk_flag,
        crisis_support_recommended=high_risk_flag,
        crisis_helpline_info=json.dumps(CRISIS_CONTACTS) if high_risk_flag else None,
        category_scores=json.dumps([c.model_dump() for c in category_score_objs]),
        educational_guidance=educational_guidance,
        ai_explanation=ai_expl,
        consent_given=payload.consent_given,
    )
    db.add(assessment)
    db.flush()

    # Save itemized responses
    for ans in payload.answers:
        resp_item = StressAssessmentResponse(
            assessment_id=assessment.id,
            question_id=ans.question_id,
            category=ans.category,
            question_text=question_by_id[ans.question_id].question_text,
            selected_option=ans.selected_option,
            score_value=ans.score_value,
            is_safety_trigger=ans.is_safety_trigger,
        )
        db.add(resp_item)

    db.commit()
    db.refresh(assessment)

    indication_summary = (
        f"Screening indicates {severity.replace('_', ' ').lower()} stress/trauma indicators. "
        f"Identified {len(contributing_areas)} area(s) for positive wellness focus."
    )

    return AssessmentResultResponse(
        id=assessment.id,
        user_id=assessment.user_id,
        patient_id=assessment.patient_id,
        assessment_type=assessment.assessment_type,
        total_score=assessment.total_score,
        max_possible_score=assessment.max_possible_score,
        percentage_score=assessment.percentage_score,
        severity_level=assessment.severity_level,
        indication_summary=indication_summary,
        contributing_areas=contributing_areas,
        high_risk_flag=assessment.high_risk_flag,
        crisis_support_recommended=assessment.crisis_support_recommended,
        crisis_helpline_info=CRISIS_CONTACTS if assessment.crisis_support_recommended else None,
        category_scores=category_score_objs,
        educational_guidance=assessment.educational_guidance or educational_guidance,
        ai_explanation=assessment.ai_explanation or ai_expl,
        disclaimer=DISCLAIMER_TEXT,
        created_at=assessment.created_at,
    )


def get_user_assessment_history(db: Session, current_user: User) -> List[AssessmentHistoryItem]:
    records = (
        db.query(StressAssessment)
        .filter(StressAssessment.user_id == current_user.id)
        .order_by(StressAssessment.created_at.desc())
        .limit(25)
        .all()
    )
    return [
        AssessmentHistoryItem(
            id=r.id,
            assessment_type=r.assessment_type,
            total_score=r.total_score,
            max_possible_score=r.max_possible_score,
            percentage_score=r.percentage_score,
            severity_level=r.severity_level,
            high_risk_flag=r.high_risk_flag,
            created_at=r.created_at,
        )
        for r in records
    ]


def get_assessment_detail(db: Session, current_user: User, assessment_id: int) -> AssessmentResultResponse:
    assessment = db.query(StressAssessment).filter(StressAssessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assessment record not found",
        )

    # Authorization: Patient can only view own, Doctor/Admin can view if authorized
    if current_user.role == UserRole.PATIENT and assessment.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this assessment record",
        )

    category_scores: List[CategoryScore] = []
    if assessment.category_scores:
        try:
            parsed = json.loads(assessment.category_scores)
            category_scores = [CategoryScore(**item) for item in parsed]
        except Exception:
            pass

    contributing = [c.category for c in category_scores if c.percentage >= 40.0]
    indication_summary = (
        f"Screening indicates {assessment.severity_level.replace('_', ' ').lower()} stress/trauma indicators."
    )

    return AssessmentResultResponse(
        id=assessment.id,
        user_id=assessment.user_id,
        patient_id=assessment.patient_id,
        assessment_type=assessment.assessment_type,
        total_score=assessment.total_score,
        max_possible_score=assessment.max_possible_score,
        percentage_score=assessment.percentage_score,
        severity_level=assessment.severity_level,
        indication_summary=indication_summary,
        contributing_areas=contributing,
        high_risk_flag=assessment.high_risk_flag,
        crisis_support_recommended=assessment.crisis_support_recommended,
        crisis_helpline_info=CRISIS_CONTACTS if assessment.crisis_support_recommended else None,
        category_scores=category_scores,
        educational_guidance=assessment.educational_guidance or "",
        ai_explanation=assessment.ai_explanation,
        disclaimer=DISCLAIMER_TEXT,
        created_at=assessment.created_at,
    )
