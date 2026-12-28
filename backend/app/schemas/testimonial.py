from datetime import datetime
from typing import Annotated, Literal, Optional
from urllib.parse import urlsplit
from uuid import UUID

from pydantic import AfterValidator, BaseModel, Field, StringConstraints

from app.models.testimonial import TestimonialStatus


def _clean_linkedin_url(value: Optional[str]) -> Optional[str]:
    """Blank becomes None. Only https links to linkedin.com."""
    value = (value or "").strip()
    if not value:
        return None
    if "://" not in value:
        value = f"https://{value}"
    parts = urlsplit(value)
    host = (parts.hostname or "").lower()
    if parts.scheme not in ("http", "https") or not (
        host == "linkedin.com" or host.endswith(".linkedin.com")
    ):
        raise ValueError("Enter a linkedin.com profile link")
    return value


ShortText = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]


class TestimonialSubmit(BaseModel):
    """What a client sends through an invite link."""

    name: ShortText
    role: ShortText
    company: ShortText
    testimonial_text: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)
    ]
    linkedin_url: Annotated[Optional[str], AfterValidator(_clean_linkedin_url)] = None


class TestimonialProject(BaseModel):
    title: str
    slug: str
    live_url: Optional[str]

    model_config = {"from_attributes": True}


class TestimonialPublicResponse(BaseModel):
    id: UUID
    name: str
    role: str
    company: str
    photo: Optional[str]
    testimonial_text: str
    project: Optional[TestimonialProject]
    verified: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TestimonialAdminResponse(BaseModel):
    id: UUID
    name: Optional[str]
    role: Optional[str]
    company: Optional[str]
    photo: Optional[str]
    testimonial_text: Optional[str]
    linkedin_url: Optional[str]
    rating: Optional[int]
    project_id: Optional[UUID]
    status: TestimonialStatus
    token: Optional[str]
    verified: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TestimonialUpdate(BaseModel):
    status: Optional[Literal["approved", "rejected"]] = None
    project_id: Optional[UUID] = None


class ClientTestimonialCreate(BaseModel):
    content: str
    rating: int = Field(ge=1, le=5)
    author_role: Optional[str] = None


class ClientTestimonialResponse(BaseModel):
    id: UUID
    name: str
    role: str
    company: str
    testimonial_text: str
    rating: int
    created_at: datetime

    model_config = {"from_attributes": True}
