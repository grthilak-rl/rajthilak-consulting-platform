import pytest

from app.models.case_study import CaseStudy

BASE = {
    "slug": "demo",
    "title": "Demo",
    "role": "Engineer",
    "description": "A demo project",
    "industry": "SaaS",
}


async def _create(client, headers, **extra):
    return await client.post(
        "/api/admin/case-studies", json={**BASE, **extra}, headers=headers
    )


@pytest.mark.anyio
async def test_live_url_is_optional(client, auth_headers):
    res = await _create(client, auth_headers)
    assert res.status_code == 201
    assert res.json()["live_url"] is None


@pytest.mark.anyio
async def test_live_url_round_trip(client, auth_headers):
    res = await _create(client, auth_headers, live_url=" https://example.com/app ")
    assert res.status_code == 201
    study = res.json()
    assert study["live_url"] == "https://example.com/app"

    res = await client.get("/api/public/case-studies/demo")
    assert res.json()["live_url"] == "https://example.com/app"
    res = await client.get("/api/public/case-studies")
    assert res.json()[0]["live_url"] == "https://example.com/app"

    url = f"/api/admin/case-studies/{study['id']}"
    # Updating another field leaves it alone; null or blank clears it.
    res = await client.patch(url, json={"title": "New"}, headers=auth_headers)
    assert res.json()["live_url"] == "https://example.com/app"
    res = await client.patch(url, json={"live_url": ""}, headers=auth_headers)
    assert res.json()["live_url"] is None


@pytest.mark.anyio
@pytest.mark.parametrize("bad", ["javascript:alert(1)", "example.com", "https://"])
async def test_live_url_rejects_non_http_links(client, auth_headers, bad):
    res = await _create(client, auth_headers, live_url=bad)
    assert res.status_code == 400


async def _featured_slugs(client):
    res = await client.get("/api/public/case-studies")
    return [s["slug"] for s in res.json() if s["featured"]]


@pytest.mark.anyio
async def test_only_one_case_study_is_featured(client, auth_headers):
    first = (await _create(client, auth_headers, slug="a", featured=True)).json()
    second = (await _create(client, auth_headers, slug="b", featured=True)).json()
    assert await _featured_slugs(client) == ["b"]

    # Featuring through an update moves it back.
    url = f"/api/admin/case-studies/{first['id']}"
    res = await client.patch(url, json={"featured": True}, headers=auth_headers)
    assert res.json()["featured"] is True
    assert await _featured_slugs(client) == ["a"]

    # Saving a non-featured project, or another field, changes nothing.
    await _create(client, auth_headers, slug="c")
    url = f"/api/admin/case-studies/{second['id']}"
    await client.patch(
        url, json={"title": "New", "featured": False}, headers=auth_headers
    )
    await client.patch(url, json={"title": "Newer"}, headers=auth_headers)
    assert await _featured_slugs(client) == ["a"]


@pytest.mark.anyio
async def test_technology_description_is_optional(client, auth_headers):
    techs = [
        {"name": "Redis", "category": "Tools", "description": " Caches sessions "},
        {"name": "React", "category": "Framework"},
        {"name": "Docker", "category": "Tools", "description": "  "},
    ]
    res = await _create(client, auth_headers, technologies=techs)
    assert res.status_code == 201

    async def descriptions():
        res = await client.get("/api/public/case-studies/demo")
        return [t["description"] for t in res.json()["technologies"]]

    assert await descriptions() == ["Caches sessions", None, None]

    techs[1]["description"] = "Renders the UI"
    url = f"/api/admin/case-studies/{res.json()['id']}"
    await client.patch(url, json={"technologies": techs}, headers=auth_headers)
    assert await descriptions() == ["Caches sessions", "Renders the UI", None]


@pytest.mark.anyio
async def test_technologies_saved_before_descriptions_still_load(client, db):
    db.add(CaseStudy(**BASE, technologies=[{"name": "Go", "category": "Language"}]))
    db.commit()
    res = await client.get("/api/public/case-studies")
    assert res.json()[0]["technologies"][0]["description"] is None


@pytest.mark.anyio
async def test_logo_round_trip(client, auth_headers):
    res = await _create(client, auth_headers)
    assert res.json()["logo_url"] is None
    url = f"/api/admin/case-studies/{res.json()['id']}"

    res = await client.patch(
        url, json={"logo_url": "/uploads/a_Logo.SVG"}, headers=auth_headers
    )
    assert res.json()["logo_url"] == "/uploads/a_Logo.SVG"
    res = await client.get("/api/public/case-studies")
    assert res.json()[0]["logo_url"] == "/uploads/a_Logo.SVG"

    res = await client.patch(url, json={"logo_url": None}, headers=auth_headers)
    assert res.json()["logo_url"] is None


@pytest.mark.anyio
@pytest.mark.parametrize("bad", ["/uploads/a.gif", "https://example.com/a.png"])
async def test_logo_must_be_an_uploaded_image(client, auth_headers, bad):
    res = await _create(client, auth_headers, logo_url=bad)
    assert res.status_code == 400
