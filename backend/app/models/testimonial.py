import enum
import uuid

from sqlalchemy import (
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class TestimonialStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class Testimonial(Base):
    """A testimonial, or an invite link that has not been used yet.

    An invite creates the row with just a token. Name, role, company and text
    stay empty until the client submits, so no text means the link is unused.
    """

    __tablename__ = "testimonials"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=True)
    role = Column(String, nullable=True)
    company = Column(String, nullable=True)
    photo = Column(String, nullable=True)  # "/uploads/..."
    testimonial_text = Column(Text, nullable=True)
    linkedin_url = Column(String, nullable=True)
    rating = Column(Integer, nullable=True)  # Only from the client portal form
    project_id = Column(
        UUID(as_uuid=True),
        ForeignKey("case_studies.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    status = Column(
        Enum(TestimonialStatus), default=TestimonialStatus.pending, nullable=False
    )
    token = Column(String, unique=True, nullable=True, index=True)
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    project = relationship("CaseStudy")

    @property
    def verified(self) -> bool:
        """Came in through an invite link."""
        return self.token is not None
