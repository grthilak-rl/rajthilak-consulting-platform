"""add logo_url to case_studies

Revision ID: 008
Revises: 007
Create Date: 2027-01-02

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "008"
down_revision: Union[str, None] = "007"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("case_studies", sa.Column("logo_url", sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column("case_studies", "logo_url")
