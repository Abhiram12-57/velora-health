from datetime import datetime

from sqlalchemy import Column, Date, DateTime, ForeignKey, Integer, JSON, Text
from sqlalchemy.orm import relationship

from app.db.database import Base


class MedicalRecord(Base):
    __tablename__ = "medical_records"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False, index=True)
    appointment_id = Column(
        Integer,
        ForeignKey("appointments.id"),
        unique=True,
        nullable=False,
        index=True,
    )
    chief_complaint = Column(Text, nullable=False)
    symptoms = Column(Text, nullable=True)
    diagnosis = Column(Text, nullable=False, index=True)
    treatment_plan = Column(Text, nullable=False)
    medications = Column(Text, nullable=True)
    doctor_notes = Column(Text, nullable=True)
    vital_signs = Column(JSON, nullable=True)
    allergies = Column(Text, nullable=True)
    follow_up_date = Column(Date, nullable=True)
    report_metadata = Column(JSON, nullable=True)
    lab_report_metadata = Column(JSON, nullable=True)
    imaging_metadata = Column(JSON, nullable=True)
    ai_analysis_metadata = Column(JSON, nullable=True)
    prescription_metadata = Column(JSON, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(
        DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    patient = relationship("Patient", back_populates="medical_records")
    doctor = relationship("Doctor", back_populates="medical_records")
    appointment = relationship("Appointment", back_populates="medical_record")
    prescription = relationship(
        "Prescription",
        back_populates="medical_record",
        uselist=False,
    )
    documents = relationship("MedicalDocument", back_populates="medical_record")
