"""Add scoped trial document and extraction state fields."""
from alembic import op
import sqlalchemy as sa

revision = "s8t9u0v1w2x3"
down_revision = "r7s8t9u0v1w2"
branch_labels = None
depends_on = None

def upgrade() -> None:
    with op.batch_alter_table("trial_documents") as batch:
        batch.add_column(sa.Column("site_id", sa.Integer(), nullable=True))
        batch.create_foreign_key("fk_trial_documents_site_id", "research_sites", ["site_id"], ["id"], ondelete="SET NULL")
        batch.create_index("ix_trial_documents_site_id", ["site_id"])
    op.add_column("trial_documents", sa.Column("processing_status", sa.String(30), nullable=False, server_default="pending"))
    op.add_column("trial_documents", sa.Column("ocr_status", sa.String(30), nullable=False, server_default="pending"))
    op.add_column("trial_documents", sa.Column("ai_analysis_status", sa.String(30), nullable=False, server_default="not_requested"))

def downgrade() -> None:
    op.drop_column("trial_documents", "ai_analysis_status")
    op.drop_column("trial_documents", "ocr_status")
    op.drop_column("trial_documents", "processing_status")
    with op.batch_alter_table("trial_documents") as batch:
        batch.drop_index("ix_trial_documents_site_id")
        batch.drop_constraint("fk_trial_documents_site_id", type_="foreignkey")
        batch.drop_column("site_id")
