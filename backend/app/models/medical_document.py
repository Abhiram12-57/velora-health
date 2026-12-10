from datetime import datetime
from enum import Enum

from sqlalchemy import Boolean, Column, DateTime
from sqlalchemy import Enum as SQLAlchemyEnum
from sqlalchemy import ForeignKey, Integer, LargeBinary, String, Text
from sqlalchemy.orm import deferred, relationship

from app.db.database import Base


class DocumentCategory(str, Enum):
    BLOOD_REPORT = "Blood Report"
    X_RAY = "X-Ray"
    MRI = "MRI"
    CT_SCAN = "CT Scan"
    ULTRASOUND = "Ultrasound"
    ECG = "ECG"
    PRESCRIPTION = "Prescription"
    INSURANCE = "Insurance"
    OTHER = "Other"


class MedicalDocument(Base):
    __tablename__ = "medical_documents"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=True, index=True)
    medical_record_id = Column(
        Integer,
        ForeignKey("medical_records.id"),
        nullable=True,
        index=True,
    )
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_type = Column(String(20), nullable=False, index=True)
    mime_type = Column(String(100), nullable=False)
    file_size = Column(Integer, nullable=False)
    storage_path = Column(String(500), nullable=False)
    file_content = deferred(Column(LargeBinary, nullable=True))
    document_category = Column(
        SQLAlchemyEnum(DocumentCategory, name="document_category"),
        nullable=False,
        index=True,
    )
    uploaded_by = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    upload_date = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
    description = Column(Text, nullable=True)
    is_ai_processed = Column(Boolean, nullable=False, default=False)
    ai_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    patient = relationship("Patient", back_populates="documents")
    doctor = relationship("Doctor", back_populates="documents")
    medical_record = relationship("MedicalRecord", back_populates="documents")
    uploader = relationship("User", back_populates="uploaded_documents")
