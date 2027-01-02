"""split the "Data & Messaging" technology category

Revision ID: 007
Revises: 006
Create Date: 2027-01-02

The category is now two: "Database" and "Messaging". Every project technology
filed under the old one is a database. The About page's skill groups can also
list message brokers, so those move to their own "Messaging" group.

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "007"
down_revision: Union[str, None] = "006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

OLD = "Data & Messaging"
DATABASE = "Database"
MESSAGING = "Messaging"
BROKERS = {"kafka", "apache kafka", "rabbitmq", "activemq", "nats", "mqtt", "aws sqs", "sqs"}

case_studies = sa.table(
    "case_studies",
    sa.column("id", postgresql.UUID(as_uuid=True)),
    sa.column("technologies", postgresql.JSON),
)
site_content = sa.table(
    "site_content",
    sa.column("key", sa.String),
    sa.column("metadata", postgresql.JSON),
)


def _rename_technologies(renames: dict[str, str]) -> None:
    conn = op.get_bind()
    for id_, technologies in conn.execute(
        sa.select(case_studies.c.id, case_studies.c.technologies)
    ).all():
        updated = [
            {**tech, "category": renames.get(tech.get("category"), tech.get("category"))}
            for tech in technologies or []
        ]
        if updated != (technologies or []):
            conn.execute(
                case_studies.update()
                .where(case_studies.c.id == id_)
                .values(technologies=updated)
            )


def _update_skill_groups(convert) -> None:
    conn = op.get_bind()
    where = site_content.c.key == "about_tech_stack"
    metadata = conn.execute(
        sa.select(site_content.c.metadata).where(where)
    ).scalar_one_or_none()
    groups = (metadata or {}).get("categories")
    if not groups:
        return
    updated = convert(groups)
    if updated != groups:
        conn.execute(
            site_content.update()
            .where(where)
            .values(metadata={**metadata, "categories": updated})
        )


def _split(groups: list[dict]) -> list[dict]:
    result = []
    for group in groups:
        if group.get("name") != OLD:
            result.append(group)
            continue
        techs = group.get("techs") or []
        brokers = [t for t in techs if t.strip().lower() in BROKERS]
        databases = [t for t in techs if t not in brokers]
        if databases or not brokers:
            result.append({**group, "name": DATABASE, "techs": databases})
        if brokers:
            result.append({**group, "name": MESSAGING, "techs": brokers})
    return result


def _merge(groups: list[dict]) -> list[dict]:
    result = []
    merged = None
    for group in groups:
        if group.get("name") not in (DATABASE, MESSAGING):
            result.append(group)
        elif merged is None:
            merged = {**group, "name": OLD, "techs": list(group.get("techs") or [])}
            result.append(merged)
        else:
            merged["techs"] += group.get("techs") or []
    return result


def upgrade() -> None:
    _rename_technologies({OLD: DATABASE})
    _update_skill_groups(_split)


def downgrade() -> None:
    _rename_technologies({DATABASE: OLD, MESSAGING: OLD})
    _update_skill_groups(_merge)
