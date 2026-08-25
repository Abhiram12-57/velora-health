"""create ai interactions table

Revision ID: h8i9j0k1l2m3
Revises: g7h8i9j0k1l2
Create Date: 2026-07-01 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "h8i9j0k1l2m3"
down_revision: Union[str, Sequence[str], None] = "g7h8i9j0k1l2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


ai_feature = postgresql.ENUM(
    "CHAT",
    "PRESCRIPTION_SUMMARY",
    "MEDICAL_RECORD_SUMMARY",
    "DOCUMENT_SUMMARY",
    "HEALTH_SUMMARY",
    name="ai_feature",
    create_type=False,
)


def upgrade() -> None:
    ai_feature.create(op.get_bind(), checkfirst=True)
    op.create_table(
        "ai_interactions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("patient_id", sa.Integer(), nullable=True),
        sa.Column("feature", ai_feature, nullable=False),
        sa.Column("provider", sa.Text(), nullable=False),
        sa.Column("model", sa.Text(), nullable=False),
        sa.Column("prompt", sa.Text(), nullable=False),
        sa.Column("response", sa.Text(), nullable=False),
        sa.Column("context_metadata", sa.JSON(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.ForeignKeyConstraint(["patient_id"], ["patients.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_ai_interactions_id"), "ai_interactions", ["id"])
    op.create_index(
        op.f("ix_ai_interactions_patient_id"),
        "ai_interactions",
        ["patient_id"],
    )
    op.create_index(op.f("ix_ai_interactions_user_id"), "ai_interactions", ["user_id"])


def downgrade() -> None:
    op.drop_index(op.f("ix_ai_interactions_user_id"), table_name="ai_interactions")
    op.drop_index(op.f("ix_ai_interactions_patient_id"), table_name="ai_interactions")
    op.drop_index(op.f("ix_ai_interactions_id"), table_name="ai_interactions")
    op.drop_table("ai_interactions")
    ai_feature.drop(op.get_bind(), checkfirst=True)
