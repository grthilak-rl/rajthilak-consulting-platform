"""add live_url to case_studies

Revision ID: 005
Revises: 004
Create Date: 2026-12-27

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "005"
down_revision: Union[str, None] = "004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("case_studies", sa.Column("live_url", sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column("case_studies", "live_url")
