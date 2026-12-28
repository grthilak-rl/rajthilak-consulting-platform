import os
import secrets
import uuid as uuid_mod
from pathlib import Path
from typing import Optional
from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Request,
    UploadFile,
    status,
)
from pydantic import ValidationError
from sqlalchemy.orm import Session, joinedload

from app.core.config import UPLOAD_DIR
from app.core.database import get_db
from app.core.deps import require_admin
from app.core.limiter import limiter
from app.models.case_study import CaseStudy
from app.models.testimonial import Testimonial, TestimonialStatus
from app.schemas.testimonial import (
    TestimonialAdminResponse,
    TestimonialPublicResponse,
    TestimonialSubmit,
    TestimonialUpdate,
)

router = APIRouter()
admin_router = APIRouter(dependencies=[Depends(require_admin)])

MAX_PHOTO_SIZE = 5 * 1024 * 1024  # 5 MB


# ── Helpers ──────────────────────────────────────────────────


def _photo_extension(data: bytes) -> Optional[str]:
    """Image type from the content itself. SVG is left out on purpose: it can
    carry scripts, and these uploads come from people without an account."""
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


def _save_photo(data: bytes, extension: str) -> str:
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    name = f"testimonial_{uuid_mod.uuid4().hex}{extension}"
    (Path(UPLOAD_DIR) / name).write_bytes(data)
    return f"/uploads/{name}"


def _delete_photo(url: Optional[str]) -> None:
    if url:
        (Path(UPLOAD_DIR) / Path(url).name).unlink(missing_ok=True)


def _submission_error(exc: ValidationError) -> str:
    """First problem, worded for the client filling in the form."""
    error = exc.errors()[0]
    if error["loc"][0] == "linkedin_url":
        return "LinkedIn URL must be a linkedin.com profile link"
    label = str(error["loc"][0]).replace("_text", "").capitalize()
    if error["type"] == "string_too_long":
        return f"{label} is too long (limit {error['ctx']['max_length']} characters)"
    return f"{label} is required"


def _get_unused_invite(token: str, db: Session, lock: bool = False) -> Testimonial:
    query = db.query(Testimonial).filter(Testimonial.token == token)
    if lock:
        # Two submissions at once: the second waits, then sees the link as used.
        query = query.with_for_update()
    invite = query.first()
    if not invite:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This testimonial link is not valid",
        )
    if invite.testimonial_text is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This testimonial link has already been used",
        )
    return invite


def _get_testimonial(testimonial_id: UUID, db: Session) -> Testimonial:
    testimonial = (
        db.query(Testimonial).filter(Testimonial.id == testimonial_id).first()
    )
    if not testimonial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Testimonial not found",
        )
    return testimonial


# ── Public ───────────────────────────────────────────────────


@router.get("/approved", response_model=list[TestimonialPublicResponse])
def list_approved(project_id: Optional[UUID] = None, db: Session = Depends(get_db)):
    query = (
        db.query(Testimonial)
        .options(joinedload(Testimonial.project))
        .filter(
            Testimonial.status == TestimonialStatus.approved,
            Testimonial.testimonial_text.isnot(None),
        )
    )
    if project_id:
        query = query.filter(Testimonial.project_id == project_id)
    results = []
    for testimonial in query.order_by(Testimonial.created_at.desc()).all():
        item = TestimonialPublicResponse.model_validate(testimonial)
        # A hidden project has no public page to link to.
        if testimonial.project and not testimonial.project.is_active:
            item.project = None
        results.append(item)
    return results


@router.get("/submit/{token}", status_code=status.HTTP_204_NO_CONTENT)
def check_invite(token: str, db: Session = Depends(get_db)):
    """204 when the link can be used, 404 when invalid, 409 when already used."""
    _get_unused_invite(token, db)


@router.post("/submit/{token}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("10/minute")
def submit_testimonial(
    request: Request,
    token: str,
    name: str = Form(),
    role: str = Form(),
    company: str = Form(),
    testimonial_text: str = Form(),
    linkedin_url: Optional[str] = Form(None),
    photo: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
):
    invite = _get_unused_invite(token, db, lock=True)
    try:
        body = TestimonialSubmit(
            name=name,
            role=role,
            company=company,
            testimonial_text=testimonial_text,
            linkedin_url=linkedin_url,
        )
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=_submission_error(exc),
        )

    photo_url = None
    if photo and photo.filename:
        data = photo.file.read(MAX_PHOTO_SIZE + 1)
        if len(data) > MAX_PHOTO_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Photo is too large. The limit is 5 MB",
            )
        extension = _photo_extension(data)
        if not extension:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Photo must be a JPG, PNG or WebP image",
            )
        photo_url = _save_photo(data, extension)

    for field, value in body.model_dump().items():
        setattr(invite, field, value)
    invite.photo = photo_url
    try:
        db.commit()
    except Exception:
        _delete_photo(photo_url)
        raise


# ── Admin ────────────────────────────────────────────────────


@admin_router.get("", response_model=list[TestimonialAdminResponse])
def list_testimonials(
    status: Optional[TestimonialStatus] = None, db: Session = Depends(get_db)
):
    """Includes unused invite links, which have no testimonial_text."""
    query = db.query(Testimonial)
    if status:
        query = query.filter(Testimonial.status == status)
    return query.order_by(Testimonial.created_at.desc()).all()


@admin_router.post(
    "/invite",
    response_model=TestimonialAdminResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_invite(db: Session = Depends(get_db)):
    invite = Testimonial(token=secrets.token_urlsafe(32))
    db.add(invite)
    db.commit()
    db.refresh(invite)
    return invite


@admin_router.patch("/{testimonial_id}", response_model=TestimonialAdminResponse)
def update_testimonial(
    testimonial_id: UUID, body: TestimonialUpdate, db: Session = Depends(get_db)
):
    testimonial = _get_testimonial(testimonial_id, db)
    if testimonial.testimonial_text is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This invite link has not been used yet",
        )
    if "project_id" in body.model_fields_set:
        if (
            body.project_id
            and not db.query(CaseStudy).filter(CaseStudy.id == body.project_id).first()
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Project not found",
            )
        testimonial.project_id = body.project_id
    if body.status:
        testimonial.status = TestimonialStatus(body.status)
    db.commit()
    db.refresh(testimonial)
    return testimonial


@admin_router.delete("/{testimonial_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_testimonial(testimonial_id: UUID, db: Session = Depends(get_db)):
    testimonial = _get_testimonial(testimonial_id, db)
    photo = testimonial.photo
    db.delete(testimonial)
    db.commit()
    _delete_photo(photo)
