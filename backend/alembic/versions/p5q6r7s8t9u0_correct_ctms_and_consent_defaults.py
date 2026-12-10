"""Use non-affirming defaults for consent and trial approval state.

Revision ID: p5q6r7s8t9u0
Revises: n4o5p6q7r8s9
Create Date: 2026-09-30
"""
from alembic import op
import sqlalchemy as sa


revision = "p5q6r7s8t9u0"
down_revision = "n4o5p6q7r8s9"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("stress_assessments") as batch:
        batch.alter_column("consent_given", existing_type=sa.Boolean(), server_default=sa.text("0"))
    with op.batch_alter_table("clinical_trials") as batch:
        batch.alter_column("target_sample_size", existing_type=sa.Integer(), server_default="0")
    with op.batch_alter_table("trial_participants") as batch:
        batch.alter_column("consent_obtained", existing_type=sa.Boolean(), server_default=sa.text("0"))
    with op.batch_alter_table("trial_protocols") as batch:
        batch.alter_column("approval_status", existing_type=sa.String(length=50), server_default="Not submitted")
    with op.batch_alter_table("regulatory_submissions") as batch:
        batch.alter_column("ctri_status", existing_type=sa.String(length=50), server_default="Not applied")
        batch.alter_column("ndct_compliance_status", existing_type=sa.String(length=50), server_default="Not assessed")


def downgrade() -> None:
    with op.batch_alter_table("regulatory_submissions") as batch:
        batch.alter_column("ndct_compliance_status", existing_type=sa.String(length=50), server_default="Compliant")
        batch.alter_column("ctri_status", existing_type=sa.String(length=50), server_default="Registered")
    with op.batch_alter_table("trial_protocols") as batch:
        batch.alter_column("approval_status", existing_type=sa.String(length=50), server_default="Approved")
    with op.batch_alter_table("trial_participants") as batch:
        batch.alter_column("consent_obtained", existing_type=sa.Boolean(), server_default=sa.text("1"))
    with op.batch_alter_table("clinical_trials") as batch:
        batch.alter_column("target_sample_size", existing_type=sa.Integer(), server_default="100")
    with op.batch_alter_table("stress_assessments") as batch:
        batch.alter_column("consent_given", existing_type=sa.Boolean(), server_default=sa.text("1"))
