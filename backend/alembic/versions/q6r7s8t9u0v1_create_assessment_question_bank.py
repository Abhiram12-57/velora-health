"""Create database-managed assessment questions.

Revision ID: q6r7s8t9u0v1
Revises: p5q6r7s8t9u0
Create Date: 2026-10-01
"""
from alembic import op
import sqlalchemy as sa


revision = "q6r7s8t9u0v1"
down_revision = "p5q6r7s8t9u0"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if op.get_bind().dialect.name == "sqlite":
        active_default = sa.text("1")
    else:
        active_default = sa.true()
    op.create_table(
        "stress_assessment_questions",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("question_key", sa.String(length=50), nullable=False),
        sa.Column("category", sa.String(length=80), nullable=False),
        sa.Column("question_text", sa.Text(), nullable=False),
        sa.Column("options", sa.JSON(), nullable=False),
        sa.Column("explanation", sa.Text(), nullable=True),
        sa.Column("order_index", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=active_default),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_stress_assessment_questions_question_key", "stress_assessment_questions", ["question_key"], unique=True)
    op.create_index("ix_stress_assessment_questions_category", "stress_assessment_questions", ["category"])
    op.create_index("ix_stress_assessment_questions_is_active", "stress_assessment_questions", ["is_active"])


def downgrade() -> None:
    op.drop_index("ix_stress_assessment_questions_is_active", table_name="stress_assessment_questions")
    op.drop_index("ix_stress_assessment_questions_category", table_name="stress_assessment_questions")
    op.drop_index("ix_stress_assessment_questions_question_key", table_name="stress_assessment_questions")
    op.drop_table("stress_assessment_questions")
