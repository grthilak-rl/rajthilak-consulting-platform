import pytest

from app.api import testimonials
from app.models.case_study import CaseStudy

ADMIN = "/api/admin/testimonials"
FORM = {
    "name": " Jane Doe ",
    "role": "CTO",
    "company": "Acme",
    "testimonial_text": "Delivered on time.",
}
PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 20


@pytest.fixture(autouse=True)
def upload_dir(tmp_path, monkeypatch):
    monkeypatch.setattr(testimonials, "UPLOAD_DIR", str(tmp_path))
    return tmp_path


@pytest.fixture()
def project(db):
    study = CaseStudy(
        slug="demo",
        title="Demo",
        role="Dev",
        description="d",
        industry="SaaS",
        live_url="https://demo.example.com",
    )
    db.add(study)
    db.commit()
    return study


async def _invite(client, headers):
    res = await client.post(f"{ADMIN}/invite", headers=headers)
    assert res.status_code == 201
    return res.json()


async def _submitted(client, headers, **extra):
    invite = await _invite(client, headers)
    url = f"/api/testimonials/submit/{invite['token']}"
    res = await client.post(url, data={**FORM, **extra})
    assert res.status_code == 204, res.text
    return invite


async def _approved(client):
    return (await client.get("/api/testimonials/approved")).json()


@pytest.mark.anyio
async def test_invite_to_approved(client, auth_headers, project):
    invite = await _invite(client, auth_headers)
    url = f"/api/testimonials/submit/{invite['token']}"
    assert (await client.get(url)).status_code == 204

    linkedin = "linkedin.com/in/jane"
    res = await client.post(url, data={**FORM, "linkedin_url": linkedin})
    assert res.status_code == 204
    assert await _approved(client) == []

    # The link works once.
    assert (await client.get(url)).status_code == 409
    assert (await client.post(url, data=FORM)).status_code == 409

    res = await client.patch(
        f"{ADMIN}/{invite['id']}",
        json={"status": "approved", "project_id": str(project.id)},
        headers=auth_headers,
    )
    assert res.json()["linkedin_url"] == "https://linkedin.com/in/jane"

    [item] = await _approved(client)
    assert item["name"] == "Jane Doe"
    assert item["verified"] is True
    assert item["project"] == {
        "title": "Demo",
        "slug": "demo",
        "live_url": "https://demo.example.com",
    }
    assert "token" not in item and "linkedin_url" not in item

    base = "/api/testimonials/approved?project_id="
    assert len((await client.get(f"{base}{project.id}")).json()) == 1
    assert (await client.get(f"{base}{invite['id']}")).json() == []


@pytest.mark.anyio
async def test_reject_unlink_and_filter(client, auth_headers, project):
    invite = await _submitted(client, auth_headers)
    url = f"{ADMIN}/{invite['id']}"
    body = {"status": "approved", "project_id": str(project.id)}
    await client.patch(url, json=body, headers=auth_headers)

    # Changing one field leaves the other alone.
    res = await client.patch(url, json={"project_id": None}, headers=auth_headers)
    assert (res.json()["status"], res.json()["project_id"]) == ("approved", None)
    await client.patch(url, json={"status": "rejected"}, headers=auth_headers)
    assert await _approved(client) == []

    for status, count in (("rejected", 1), ("approved", 0), ("pending", 0)):
        res = await client.get(f"{ADMIN}?status={status}", headers=auth_headers)
        assert len(res.json()) == count


@pytest.mark.anyio
async def test_hidden_project_is_not_linked(client, auth_headers, db, project):
    invite = await _submitted(client, auth_headers)
    body = {"status": "approved", "project_id": str(project.id)}
    await client.patch(f"{ADMIN}/{invite['id']}", json=body, headers=auth_headers)
    project.is_active = False
    db.commit()
    [item] = await _approved(client)
    assert item["project"] is None


@pytest.mark.anyio
async def test_unknown_token(client):
    url = "/api/testimonials/submit/nope"
    assert (await client.get(url)).status_code == 404
    assert (await client.post(url, data=FORM)).status_code == 404


@pytest.mark.anyio
@pytest.mark.parametrize(
    "bad, message",
    [
        ({"name": "  "}, "Name is required"),
        ({"testimonial_text": " "}, "Testimonial is required"),
        ({"testimonial_text": "x" * 2001}, "Testimonial is too long"),
        ({"linkedin_url": "https://evil.com/linkedin.com"}, "LinkedIn URL"),
        ({"linkedin_url": "javascript://linkedin.com/%0aalert(1)"}, "LinkedIn URL"),
    ],
)
async def test_invalid_submission_keeps_the_link_usable(
    client, auth_headers, bad, message
):
    invite = await _invite(client, auth_headers)
    url = f"/api/testimonials/submit/{invite['token']}"
    res = await client.post(url, data={**FORM, **bad})
    assert res.status_code == 400
    assert res.json()["detail"].startswith(message)
    assert (await client.get(url)).status_code == 204


@pytest.mark.anyio
async def test_photo_upload_and_delete(client, auth_headers, upload_dir):
    invite = await _invite(client, auth_headers)
    url = f"/api/testimonials/submit/{invite['token']}"
    svg = {"photo": ("me.png", b"<svg onload='alert(1)'/>", "image/png")}
    assert (await client.post(url, data=FORM, files=svg)).status_code == 400
    big = {"photo": ("me.png", PNG + b"0" * testimonials.MAX_PHOTO_SIZE, "image/png")}
    assert (await client.post(url, data=FORM, files=big)).status_code == 400
    assert list(upload_dir.iterdir()) == []

    png = {"photo": ("../../me.html", PNG, "text/html")}
    assert (await client.post(url, data=FORM, files=png)).status_code == 204
    [saved] = upload_dir.iterdir()
    assert saved.suffix == ".png"

    res = await client.delete(f"{ADMIN}/{invite['id']}", headers=auth_headers)
    assert res.status_code == 204
    assert list(upload_dir.iterdir()) == []


@pytest.mark.anyio
async def test_unused_invite_cannot_be_approved(client, auth_headers):
    invite = await _invite(client, auth_headers)
    url = f"{ADMIN}/{invite['id']}"
    res = await client.patch(url, json={"status": "approved"}, headers=auth_headers)
    assert res.status_code == 400


@pytest.mark.anyio
async def test_admin_endpoints_need_an_admin(client, client_headers):
    for headers, code in (({}, (401, 403)), (client_headers, (403,))):
        assert (await client.get(ADMIN, headers=headers)).status_code in code
        res = await client.post(f"{ADMIN}/invite", headers=headers)
        assert res.status_code in code
