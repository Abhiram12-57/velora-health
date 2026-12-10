"""add user profile fields

Revision ID: f1a2b3c4d5e6
Revises: d777b890ddd9
Create Date: 2026-06-28 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f1a2b3c4d5e6"
down_revision: Union[str, Sequence[str], None] = "d777b890ddd9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


user_role_enum = sa.Enum("PATIENT", "DOCTOR", "ADMIN", name="user_role")


def upgrade() -> None:
    bind = op.get_bind()
    user_role_enum.create(bind, checkfirst=True)
    insp = sa.inspect(bind)
    cols = [c["name"] for c in insp.get_columns("users")]

    if "role" not in cols:
        op.add_column(
            "users",
            sa.Column(
                "role",
                user_role_enum,
                nullable=False,
                server_default="PATIENT",
            ),
        )
    if "is_active" not in cols:
        op.add_column(
            "users",
            sa.Column(
                "is_active",
                sa.Boolean(),
                nullable=False,
                server_default=sa.text("true"),
            ),
        )
    if "created_at" not in cols:
        op.add_column(
            "users",
            sa.Column(
                "created_at",
                sa.DateTime(),
                nullable=False,
                server_default=sa.text("CURRENT_TIMESTAMP"),
            ),
        )
    if "updated_at" not in cols:
        op.add_column(
            "users",
            sa.Column(
                "updated_at",
                sa.DateTime(),
                nullable=False,
                server_default=sa.text("CURRENT_TIMESTAMP"),
            ),
        )


def downgrade() -> None:
    op.drop_column("users", "updated_at")
    op.drop_column("users", "created_at")
    op.drop_column("users", "is_active")
    op.drop_column("users", "role")

    bind = op.get_bind()
    user_role_enum.drop(bind, checkfirst=True)
