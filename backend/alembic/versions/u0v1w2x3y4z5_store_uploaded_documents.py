"""Store uploaded documents in Postgres for ephemeral free hosting."""

from alembic import op
import sqlalchemy as sa


revision = "u0v1w2x3y4z5"
down_revision = "t9u0v1w2x3y4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("medical_documents", sa.Column("file_content", sa.LargeBinary(), nullable=True))
    op.add_column("trial_documents", sa.Column("file_content", sa.LargeBinary(), nullable=True))


def downgrade() -> None:
    op.drop_column("trial_documents", "file_content")
    op.drop_column("medical_documents", "file_content")
