"""Create patient-scoped emergency cards."""

from alembic import op
import sqlalchemy as sa


revision = "t9u0v1w2x3y4"
down_revision = "s8t9u0v1w2x3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "emergency_cards",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "patient_id",
            sa.Integer(),
            sa.ForeignKey("patients.id", ondelete="CASCADE"),
            nullable=False,
            unique=True,
        ),
        sa.Column("token_hash", sa.String(length=64), nullable=True, unique=True),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="disabled"),
        sa.Column("shared_fields", sa.JSON(), nullable=False),
        sa.Column("important_notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_emergency_cards_id", "emergency_cards", ["id"])
    op.create_index("ix_emergency_cards_patient_id", "emergency_cards", ["patient_id"])
    op.create_index("ix_emergency_cards_token_hash", "emergency_cards", ["token_hash"])
    op.create_index("ix_emergency_cards_status", "emergency_cards", ["status"])


def downgrade() -> None:
    op.drop_index("ix_emergency_cards_status", table_name="emergency_cards")
    op.drop_index("ix_emergency_cards_token_hash", table_name="emergency_cards")
    op.drop_index("ix_emergency_cards_patient_id", table_name="emergency_cards")
    op.drop_index("ix_emergency_cards_id", table_name="emergency_cards")
    op.drop_table("emergency_cards")
