"""turn testimonials into an invite and approval system

Revision ID: 006
Revises: 005
Create Date: 2026-12-28

Reworks the existing testimonials table instead of adding a second one.
Testimonials that were visible stay visible (approved); hidden ones, which
were waiting for review, become pending.

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "006"
down_revision: Union[str, None] = "005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

RENAMES = [
    ("author_name", "name", sa.String()),
    ("author_role", "role", sa.String()),
    ("author_company", "company", sa.String()),
    ("content", "testimonial_text", sa.Text()),
]
STATUS = postgresql.ENUM(
    "pending", "approved", "rejected", name="testimonialstatus", create_type=False
)


def upgrade() -> None:
    for old, new, type_ in RENAMES:
        op.alter_column(
            "testimonials", old, new_column_name=new, existing_type=type_, nullable=True
        )
    op.alter_column(
        "testimonials",
        "rating",
        existing_type=sa.Integer(),
        nullable=True,
        server_default=None,
    )

    op.add_column("testimonials", sa.Column("photo", sa.String(), nullable=True))
    op.add_column("testimonials", sa.Column("linkedin_url", sa.String(), nullable=True))
    op.add_column(
        "testimonials",
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.create_foreign_key(
        "fk_testimonials_project_id",
        "testimonials",
        "case_studies",
        ["project_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index("ix_testimonials_project_id", "testimonials", ["project_id"])
    op.add_column("testimonials", sa.Column("token", sa.String(), nullable=True))
    op.create_index("ix_testimonials_token", "testimonials", ["token"], unique=True)

    op.execute(
        "CREATE TYPE testimonialstatus AS ENUM ('pending', 'approved', 'rejected')"
    )
    op.add_column(
        "testimonials",
        sa.Column("status", STATUS, nullable=False, server_default="pending"),
    )
    op.execute("UPDATE testimonials SET status = 'approved' WHERE is_active")
    op.alter_column("testimonials", "status", server_default=None)

    # Replaced by status, worked out from the name, and never shown anywhere.
    op.drop_column("testimonials", "is_active")
    op.drop_column("testimonials", "author_initials")
    op.drop_column("testimonials", "featured")


def downgrade() -> None:
    # Unused invite links have nothing the old table could hold.
    op.execute("DELETE FROM testimonials WHERE testimonial_text IS NULL")

    op.add_column(
        "testimonials",
        sa.Column("featured", sa.Boolean(), nullable=False, server_default="false"),
    )
    op.add_column(
        "testimonials",
        sa.Column("author_initials", sa.String(5), nullable=False, server_default="?"),
    )
    op.execute(
        "UPDATE testimonials SET author_initials = upper(left(name, 1) || "
        "left(split_part(name, ' ', 2), 1))"
    )
    op.alter_column("testimonials", "author_initials", server_default=None)
    op.add_column(
        "testimonials",
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
    )
    op.execute("UPDATE testimonials SET is_active = (status = 'approved')")

    op.drop_column("testimonials", "status")
    op.execute("DROP TYPE testimonialstatus")
    op.drop_index("ix_testimonials_token", table_name="testimonials")
    op.drop_column("testimonials", "token")
    op.drop_index("ix_testimonials_project_id", table_name="testimonials")
    op.drop_constraint(
        "fk_testimonials_project_id", "testimonials", type_="foreignkey"
    )
    op.drop_column("testimonials", "project_id")
    op.drop_column("testimonials", "linkedin_url")
    op.drop_column("testimonials", "photo")

    op.execute("UPDATE testimonials SET rating = 5 WHERE rating IS NULL")
    op.alter_column(
        "testimonials",
        "rating",
        existing_type=sa.Integer(),
        nullable=False,
        server_default="5",
    )
    for old, new, type_ in RENAMES:
        op.alter_column(
            "testimonials", new, new_column_name=old, existing_type=type_, nullable=False
        )
