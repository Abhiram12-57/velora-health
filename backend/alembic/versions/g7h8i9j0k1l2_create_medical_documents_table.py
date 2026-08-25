"""create medical documents table

Revision ID: g7h8i9j0k1l2
Revises: e6f7a8b9c0d1
Create Date: 2026-06-30 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "g7h8i9j0k1l2"
down_revision: Union[str, Sequence[str], None] = "e6f7a8b9c0d1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


document_category = postgresql.ENUM(
    "BLOOD_REPORT",
    "X_RAY",
    "MRI",
    "CT_SCAN",
    "ULTRASOUND",
    "ECG",
    "PRESCRIPTION",
    "INSURANCE",
    "OTHER",
    name="document_category",
    create_type=False,
)


def upgrade() -> None:
    document_category.create(op.get_bind(), checkfirst=True)
    op.create_table(
        "medical_documents",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("patient_id", sa.Integer(), nullable=False),
        sa.Column("doctor_id", sa.Integer(), nullable=False),
        sa.Column("medical_record_id", sa.Integer(), nullable=True),
        sa.Column("filename", sa.String(length=255), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("file_type", sa.String(length=20), nullable=False),
        sa.Column("mime_type", sa.String(length=100), nullable=False),
        sa.Column("file_size", sa.Integer(), nullable=False),
        sa.Column("storage_path", sa.String(length=500), nullable=False),
        sa.Column("document_category", document_category, nullable=False),
        sa.Column("uploaded_by", sa.Integer(), nullable=False),
        sa.Column(
            "upload_date",
            sa.DateTime(),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column(
            "is_ai_processed",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
        sa.Column("ai_summary", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.ForeignKeyConstraint(["doctor_id"], ["doctors.id"]),
        sa.ForeignKeyConstraint(["medical_record_id"], ["medical_records.id"]),
        sa.ForeignKeyConstraint(["patient_id"], ["patients.id"]),
        sa.ForeignKeyConstraint(["uploaded_by"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_medical_documents_doctor_id"), "medical_documents", ["doctor_id"])
    op.create_index(op.f("ix_medical_documents_document_category"), "medical_documents", ["document_category"])
    op.create_index(op.f("ix_medical_documents_file_type"), "medical_documents", ["file_type"])
    op.create_index(op.f("ix_medical_documents_id"), "medical_documents", ["id"])
    op.create_index(op.f("ix_medical_documents_medical_record_id"), "medical_documents", ["medical_record_id"])
    op.create_index(op.f("ix_medical_documents_patient_id"), "medical_documents", ["patient_id"])
    op.create_index(op.f("ix_medical_documents_upload_date"), "medical_documents", ["upload_date"])
    op.create_index(op.f("ix_medical_documents_uploaded_by"), "medical_documents", ["uploaded_by"])


def downgrade() -> None:
    op.drop_index(op.f("ix_medical_documents_uploaded_by"), table_name="medical_documents")
    op.drop_index(op.f("ix_medical_documents_upload_date"), table_name="medical_documents")
    op.drop_index(op.f("ix_medical_documents_patient_id"), table_name="medical_documents")
    op.drop_index(op.f("ix_medical_documents_medical_record_id"), table_name="medical_documents")
    op.drop_index(op.f("ix_medical_documents_id"), table_name="medical_documents")
    op.drop_index(op.f("ix_medical_documents_file_type"), table_name="medical_documents")
    op.drop_index(op.f("ix_medical_documents_document_category"), table_name="medical_documents")
    op.drop_index(op.f("ix_medical_documents_doctor_id"), table_name="medical_documents")
    op.drop_table("medical_documents")
    document_category.drop(op.get_bind(), checkfirst=True)
