from datetime import datetime
from enum import Enum

from sqlalchemy import Column, DateTime, ForeignKey, Integer, JSON, Text
from sqlalchemy import Enum as SQLAlchemyEnum
from sqlalchemy.orm import relationship

from app.db.database import Base


class AIFeature(str, Enum):
    CHAT = "CHAT"
    PRESCRIPTION_SUMMARY = "PRESCRIPTION_SUMMARY"
    MEDICAL_RECORD_SUMMARY = "MEDICAL_RECORD_SUMMARY"
    DOCUMENT_SUMMARY = "DOCUMENT_SUMMARY"
    HEALTH_SUMMARY = "HEALTH_SUMMARY"


class AIInteraction(Base):
    __tablename__ = "ai_interactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=True, index=True)
    feature = Column(SQLAlchemyEnum(AIFeature, name="ai_feature"), nullable=False)
    provider = Column(Text, nullable=False)
    model = Column(Text, nullable=False)
    prompt = Column(Text, nullable=False)
    response = Column(Text, nullable=False)
    context_metadata = Column(JSON, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    user = relationship("User", back_populates="ai_interactions")
    patient = relationship("Patient", back_populates="ai_interactions")
