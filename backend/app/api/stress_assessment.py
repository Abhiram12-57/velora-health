from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.stress_assessment import StressAssessmentQuestion
from app.models.user import User, UserRole
from app.schemas.stress_assessment import (
    AssessmentHistoryItem,
    AssessmentResultResponse,
    AssessmentSubmitRequest,
    QuestionAdminCreate,
    QuestionAdminResponse,
    QuestionAdminUpdate,
    QuestionItem,
)
from app.services.stress_assessment_service import (
    get_assessment_detail,
    get_assessment_questions,
    get_admin_question_records,
    get_user_assessment_history,
    submit_assessment,
)

router = APIRouter(
    prefix="/assessments",
    tags=["Stress & Trauma Assessment (SIH26093)"],
)


@router.get(
    "/questions",
    response_model=List[QuestionItem],
    summary="Retrieve structured screening questions for stress & trauma assessment",
)
def fetch_questions(db: Session = Depends(get_db)) -> List[QuestionItem]:
    return get_assessment_questions(db)


def _require_admin(current_user: User) -> None:
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Administrator role required")


@router.get("/admin/questions", response_model=List[QuestionAdminResponse])
def list_managed_questions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[QuestionAdminResponse]:
    _require_admin(current_user)
    return [QuestionAdminResponse.model_validate(item) for item in get_admin_question_records(db)]


@router.post("/admin/questions", response_model=QuestionAdminResponse, status_code=status.HTTP_201_CREATED)
def create_managed_question(
    payload: QuestionAdminCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuestionAdminResponse:
    _require_admin(current_user)
    if db.query(StressAssessmentQuestion).filter_by(question_key=payload.id).first():
        raise HTTPException(status_code=409, detail="Question identifier already exists")
    record = StressAssessmentQuestion(
        question_key=payload.id,
        category=payload.category,
        question_text=payload.question,
        options=[option.model_dump() for option in payload.options],
        explanation=payload.explanation,
        order_index=payload.order_index,
        is_active=payload.is_active,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return QuestionAdminResponse(
        id=record.question_key, category=record.category, question=record.question_text,
        options=record.options, explanation=record.explanation, order_index=record.order_index,
        is_active=record.is_active, created_at=record.created_at, updated_at=record.updated_at,
    )


@router.patch("/admin/questions/{question_key}", response_model=QuestionAdminResponse)
def update_managed_question(
    question_key: str,
    payload: QuestionAdminUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuestionAdminResponse:
    _require_admin(current_user)
    record = db.query(StressAssessmentQuestion).filter_by(question_key=question_key).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Assessment question not found")
    changes = payload.model_dump(exclude_unset=True)
    mapping = {"question": "question_text"}
    for field, value in changes.items():
        if field == "options" and value is not None:
            value = [option.model_dump() for option in payload.options]
        setattr(record, mapping.get(field, field), value)
    db.commit()
    db.refresh(record)
    return QuestionAdminResponse(
        id=record.question_key, category=record.category, question=record.question_text,
        options=record.options, explanation=record.explanation, order_index=record.order_index,
        is_active=record.is_active, created_at=record.created_at, updated_at=record.updated_at,
    )


@router.post(
    "/submit",
    response_model=AssessmentResultResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit assessment answers, evaluate safety, and calculate screening result",
)
def evaluate_assessment(
    payload: AssessmentSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AssessmentResultResponse:
    return submit_assessment(db, current_user, payload)


@router.get(
    "/history",
    response_model=List[AssessmentHistoryItem],
    summary="Retrieve assessment history for authenticated user",
)
def fetch_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[AssessmentHistoryItem]:
    return get_user_assessment_history(db, current_user)


@router.get(
    "/{assessment_id}",
    response_model=AssessmentResultResponse,
    summary="Retrieve detailed assessment result by ID",
)
def fetch_assessment(
    assessment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AssessmentResultResponse:
    return get_assessment_detail(db, current_user, assessment_id)
