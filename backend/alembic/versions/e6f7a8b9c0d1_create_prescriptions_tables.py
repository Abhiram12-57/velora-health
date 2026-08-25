"""create prescriptions tables

Revision ID: e6f7a8b9c0d1
Revises: d5e6f7a8b9c0
Create Date: 2026-06-29 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e6f7a8b9c0d1"
down_revision: Union[str, Sequence[str], None] = "d5e6f7a8b9c0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "prescriptions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("medical_record_id", sa.Integer(), nullable=False),
        sa.Column("patient_id", sa.Integer(), nullable=False),
        sa.Column("doctor_id", sa.Integer(), nullable=False),
        sa.Column("prescription_date", sa.Date(), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("ai_explanation_metadata", sa.JSON(), nullable=True),
        sa.Column("reminder_metadata", sa.JSON(), nullable=True),
        sa.Column("interaction_check_metadata", sa.JSON(), nullable=True),
        sa.Column("pharmacy_metadata", sa.JSON(), nullable=True),
        sa.Column("pdf_metadata", sa.JSON(), nullable=True),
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
        sa.ForeignKeyConstraint(["doctor_id"], ["doctors.id"]),
        sa.ForeignKeyConstraint(["medical_record_id"], ["medical_records.id"]),
        sa.ForeignKeyConstraint(["patient_id"], ["patients.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("medical_record_id"),
    )
    op.create_index(op.f("ix_prescriptions_doctor_id"), "prescriptions", ["doctor_id"])
    op.create_index(op.f("ix_prescriptions_id"), "prescriptions", ["id"])
    op.create_index(
        op.f("ix_prescriptions_medical_record_id"),
        "prescriptions",
        ["medical_record_id"],
        unique=True,
    )
    op.create_index(op.f("ix_prescriptions_patient_id"), "prescriptions", ["patient_id"])
    op.create_index(
        op.f("ix_prescriptions_prescription_date"),
        "prescriptions",
        ["prescription_date"],
    )

    op.create_table(
        "prescription_items",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("prescription_id", sa.Integer(), nullable=False),
        sa.Column("medicine_name", sa.String(length=255), nullable=False),
        sa.Column("dosage", sa.String(length=100), nullable=False),
        sa.Column("frequency", sa.String(length=100), nullable=False),
        sa.Column("duration_days", sa.Integer(), nullable=False),
        sa.Column("route", sa.String(length=100), nullable=True),
        sa.Column("instructions", sa.Text(), nullable=True),
        sa.Column("quantity", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["prescription_id"], ["prescriptions.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_prescription_items_id"), "prescription_items", ["id"])
    op.create_index(
        op.f("ix_prescription_items_medicine_name"),
        "prescription_items",
        ["medicine_name"],
    )
    op.create_index(
        op.f("ix_prescription_items_prescription_id"),
        "prescription_items",
        ["prescription_id"],
    )


def downgrade() -> None:
    op.drop_index(
        op.f("ix_prescription_items_prescription_id"),
        table_name="prescription_items",
    )
    op.drop_index(
        op.f("ix_prescription_items_medicine_name"),
        table_name="prescription_items",
    )
    op.drop_index(op.f("ix_prescription_items_id"), table_name="prescription_items")
    op.drop_table("prescription_items")
    op.drop_index(
        op.f("ix_prescriptions_prescription_date"),
        table_name="prescriptions",
    )
    op.drop_index(op.f("ix_prescriptions_patient_id"), table_name="prescriptions")
    op.drop_index(
        op.f("ix_prescriptions_medical_record_id"),
        table_name="prescriptions",
    )
    op.drop_index(op.f("ix_prescriptions_id"), table_name="prescriptions")
    op.drop_index(op.f("ix_prescriptions_doctor_id"), table_name="prescriptions")
    op.drop_table("prescriptions")
