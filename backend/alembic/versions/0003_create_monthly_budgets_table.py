"""create monthly_budgets table

Revision ID: 0003_create_monthly_budgets
Revises: 0002_drop_redundant_id_idx
Create Date: 2026-12-23 23:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0003_create_monthly_budgets"
down_revision: Union[str, Sequence[str], None] = "0002_drop_redundant_id_idx"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "monthly_budgets",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("month", sa.String(length=7), nullable=False),
        sa.Column("expense_limit", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.CheckConstraint(
            "expense_limit >= 0",
            name="ck_monthly_budgets_limit_non_negative",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("month", name="uq_monthly_budgets_month"),
    )


def downgrade() -> None:
    op.drop_table("monthly_budgets")
