from datetime import datetime

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from app.db.database import Base


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    specialization = Column(String(100), nullable=False, index=True)
    qualification = Column(String(255), nullable=False)
    years_of_experience = Column(Integer, nullable=False)
    medical_license_number = Column(String(100), unique=True, nullable=False, index=True)
    hospital_name = Column(String(255), nullable=True)
    consultation_fee = Column(Float, nullable=False, default=0)
    phone = Column(String(20), nullable=False)
    bio = Column(Text, nullable=True)
    consultation_duration_minutes = Column(Integer, nullable=False, default=30)
    weekly_schedule = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(
        DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    user = relationship("User", back_populates="doctor_profile")
    appointments = relationship("Appointment", back_populates="doctor")
    medical_records = relationship("MedicalRecord", back_populates="doctor")
    prescriptions = relationship("Prescription", back_populates="doctor")
    documents = relationship("MedicalDocument", back_populates="doctor")

    @property
    def display_name(self) -> str:
        return self.user.full_name if self.user else f"Doctor {self.id}"
