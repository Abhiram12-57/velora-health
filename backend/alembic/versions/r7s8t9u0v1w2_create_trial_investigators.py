"""Create trial investigator assignments."""
from alembic import op
import sqlalchemy as sa

revision = "r7s8t9u0v1w2"
down_revision = "q6r7s8t9u0v1"
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.create_table(
        "trial_investigators",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("trial_id", sa.Integer(), sa.ForeignKey("clinical_trials.id", ondelete="CASCADE"), nullable=False),
        sa.Column("site_id", sa.Integer(), sa.ForeignKey("research_sites.id", ondelete="CASCADE"), nullable=False),
        sa.Column("full_name", sa.String(150), nullable=False),
        sa.Column("role", sa.String(80), nullable=False),
        sa.Column("qualification", sa.String(255)),
        sa.Column("registration_information", sa.String(255)),
        sa.Column("email", sa.String(255)),
        sa.Column("phone", sa.String(50)),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_trial_investigators_trial_id", "trial_investigators", ["trial_id"])
    op.create_index("ix_trial_investigators_site_id", "trial_investigators", ["site_id"])

def downgrade() -> None:
    op.drop_index("ix_trial_investigators_site_id", table_name="trial_investigators")
    op.drop_index("ix_trial_investigators_trial_id", table_name="trial_investigators")
    op.drop_table("trial_investigators")
