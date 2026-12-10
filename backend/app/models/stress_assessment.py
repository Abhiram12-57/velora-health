from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from app.db.database import Base


class StressAssessmentQuestion(Base):
    __tablename__ = "stress_assessment_questions"

    id = Column(Integer, primary_key=True, index=True)
    question_key = Column(String(50), nullable=False, unique=True, index=True)
    category = Column(String(80), nullable=False, index=True)
    question_text = Column(Text, nullable=False)
    options = Column(JSON, nullable=False)
    explanation = Column(Text, nullable=True)
    order_index = Column(Integer, nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True, index=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class StressAssessment(Base):
    __tablename__ = "stress_assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="SET NULL"), nullable=True, index=True)

    assessment_type = Column(String(60), nullable=False, default="STRESS_TRAUMA_SCREENING")
    total_score = Column(Integer, nullable=False, default=0)
    max_possible_score = Column(Integer, nullable=False, default=100)
    percentage_score = Column(Float, nullable=False, default=0.0)
    severity_level = Column(String(50), nullable=False, default="MINIMAL")
    
    # Safety detection and emergency support flags
    high_risk_flag = Column(Boolean, nullable=False, default=False)
    crisis_support_recommended = Column(Boolean, nullable=False, default=False)
    crisis_helpline_info = Column(Text, nullable=True)
    
    # Subscores across 8 structured dimensions (JSON string)
    category_scores = Column(Text, nullable=True)
    
    # Educational guidance and safe AI explanation
    educational_guidance = Column(Text, nullable=True)
    ai_explanation = Column(Text, nullable=True)
    consent_given = Column(Boolean, nullable=False, default=False)

    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(
        DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    user = relationship("User", foreign_keys=[user_id])
    patient = relationship("Patient", foreign_keys=[patient_id])
    responses = relationship(
        "StressAssessmentResponse",
        back_populates="assessment",
        cascade="all, delete-orphan",
    )


class StressAssessmentResponse(Base):
    __tablename__ = "stress_assessment_responses"

    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(
        Integer,
        ForeignKey("stress_assessments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    question_id = Column(String(50), nullable=False)
    category = Column(String(50), nullable=False)
    question_text = Column(Text, nullable=False)
    selected_option = Column(String(100), nullable=False)
    score_value = Column(Integer, nullable=False, default=0)
    is_safety_trigger = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    assessment = relationship("StressAssessment", back_populates="responses")
