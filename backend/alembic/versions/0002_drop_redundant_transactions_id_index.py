"""drop redundant transactions id index

Revision ID: 0002_drop_redundant_id_idx
Revises: 0001_create_transactions
Create Date: 2026-12-23 19:35:00.000000

"""
from typing import Sequence, Union

from alembic import op


revision: str = "0002_drop_redundant_id_idx"
down_revision: Union[str, Sequence[str], None] = "0001_create_transactions"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_index("ix_transactions_id", table_name="transactions")


def downgrade() -> None:
    op.create_index("ix_transactions_id", "transactions", ["id"], unique=False)
