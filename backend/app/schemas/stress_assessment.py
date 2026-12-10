from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator


class QuestionOption(BaseModel):
    label: str = Field(min_length=1, max_length=100)
    score: int = Field(ge=0, le=3)
    is_safety_trigger: bool = False


class QuestionItem(BaseModel):
    id: str
    category: str
    question: str
    options: List[QuestionOption]
    explanation: Optional[str] = None


class QuestionAdminCreate(BaseModel):
    id: str = Field(min_length=2, max_length=50, pattern=r"^[a-zA-Z0-9_-]+$")
    category: str = Field(min_length=1, max_length=80)
    question: str = Field(min_length=5, max_length=2000)
    options: List[QuestionOption] = Field(min_length=2, max_length=6)
    explanation: Optional[str] = Field(default=None, max_length=2000)
    order_index: int = Field(default=0, ge=0)
    is_active: bool = True

    @model_validator(mode="after")
    def unique_option_labels(self):
        labels = [option.label.strip().casefold() for option in self.options]
        if len(labels) != len(set(labels)):
            raise ValueError("Option labels must be unique")
        return self


class QuestionAdminUpdate(BaseModel):
    category: Optional[str] = Field(default=None, min_length=1, max_length=80)
    question: Optional[str] = Field(default=None, min_length=5, max_length=2000)
    options: Optional[List[QuestionOption]] = Field(default=None, min_length=2, max_length=6)
    explanation: Optional[str] = Field(default=None, max_length=2000)
    order_index: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None

    @model_validator(mode="after")
    def unique_option_labels(self):
        if self.options is not None:
            labels = [option.label.strip().casefold() for option in self.options]
            if len(labels) != len(set(labels)):
                raise ValueError("Option labels must be unique")
        return self


class QuestionAdminResponse(QuestionItem):
    order_index: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AssessmentAnswer(BaseModel):
    question_id: str
    category: str
    selected_option: str
    score_value: int
    is_safety_trigger: bool = False


class AssessmentSubmitRequest(BaseModel):
    assessment_type: str = Field(default="STRESS_TRAUMA_SCREENING")
    consent_given: bool = Field(default=False)
    answers: List[AssessmentAnswer]


class CategoryScore(BaseModel):
    category: str
    score: int
    max_score: int
    percentage: float
    status: str


class AssessmentResultResponse(BaseModel):
    id: int
    user_id: int
    patient_id: Optional[int] = None
    assessment_type: str
    total_score: int
    max_possible_score: int
    percentage_score: float
    severity_level: str
    indication_summary: str
    contributing_areas: List[str]
    high_risk_flag: bool
    crisis_support_recommended: bool
    crisis_helpline_info: Optional[Dict[str, str]] = None
    category_scores: List[CategoryScore]
    educational_guidance: str
    ai_explanation: Optional[str] = None
    disclaimer: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AssessmentHistoryItem(BaseModel):
    id: int
    assessment_type: str
    total_score: int
    max_possible_score: int
    percentage_score: float
    severity_level: str
    high_risk_flag: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
