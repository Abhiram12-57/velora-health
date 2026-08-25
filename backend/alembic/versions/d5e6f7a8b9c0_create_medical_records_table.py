"""create medical records table

Revision ID: d5e6f7a8b9c0
Revises: c4d5e6f7a8b9
Create Date: 2026-06-29 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d5e6f7a8b9c0"
down_revision: Union[str, Sequence[str], None] = "c4d5e6f7a8b9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "medical_records",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("patient_id", sa.Integer(), nullable=False),
        sa.Column("doctor_id", sa.Integer(), nullable=False),
        sa.Column("appointment_id", sa.Integer(), nullable=False),
        sa.Column("chief_complaint", sa.Text(), nullable=False),
        sa.Column("symptoms", sa.Text(), nullable=True),
        sa.Column("diagnosis", sa.Text(), nullable=False),
        sa.Column("treatment_plan", sa.Text(), nullable=False),
        sa.Column("medications", sa.Text(), nullable=True),
        sa.Column("doctor_notes", sa.Text(), nullable=True),
        sa.Column("vital_signs", sa.JSON(), nullable=True),
        sa.Column("allergies", sa.Text(), nullable=True),
        sa.Column("follow_up_date", sa.Date(), nullable=True),
        sa.Column("report_metadata", sa.JSON(), nullable=True),
        sa.Column("lab_report_metadata", sa.JSON(), nullable=True),
        sa.Column("imaging_metadata", sa.JSON(), nullable=True),
        sa.Column("ai_analysis_metadata", sa.JSON(), nullable=True),
        sa.Column("prescription_metadata", sa.JSON(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.ForeignKeyConstraint(["appointment_id"], ["appointments.id"]),
        sa.ForeignKeyConstraint(["doctor_id"], ["doctors.id"]),
        sa.ForeignKeyConstraint(["patient_id"], ["patients.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("appointment_id"),
    )
    op.create_index(
        op.f("ix_medical_records_appointment_id"),
        "medical_records",
        ["appointment_id"],
        unique=True,
    )
    op.create_index(
        op.f("ix_medical_records_diagnosis"),
        "medical_records",
        ["diagnosis"],
    )
    op.create_index(
        op.f("ix_medical_records_doctor_id"),
        "medical_records",
        ["doctor_id"],
    )
    op.create_index(op.f("ix_medical_records_id"), "medical_records", ["id"])
    op.create_index(
        op.f("ix_medical_records_patient_id"),
        "medical_records",
        ["patient_id"],
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_medical_records_patient_id"), table_name="medical_records")
    op.drop_index(op.f("ix_medical_records_id"), table_name="medical_records")
    op.drop_index(op.f("ix_medical_records_doctor_id"), table_name="medical_records")
    op.drop_index(op.f("ix_medical_records_diagnosis"), table_name="medical_records")
    op.drop_index(
        op.f("ix_medical_records_appointment_id"),
        table_name="medical_records",
    )
    op.drop_table("medical_records")
