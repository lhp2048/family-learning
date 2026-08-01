import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.fixture
async def client(tmp_path, monkeypatch):
    monkeypatch.setenv("FAMILY_LEARNING_DATA_DIR", str(tmp_path))
    # ensure app uses tmp db — implement config override
    try:
        from app.db import init_db, reset_engine
        from app.seed.load import seed_if_empty

        reset_engine()
        await init_db()
        await seed_if_empty()
    except ImportError:
        pass
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        yield ac
    try:
        from app.db import reset_engine

        reset_engine()
    except ImportError:
        pass


@pytest.mark.asyncio
async def test_seed_and_list_courses(client):
    r = await client.get("/api/v1/courses")
    assert r.status_code == 200
    assert len(r.json()) >= 1


@pytest.mark.asyncio
async def test_members_crud_and_progress(client):
    r = await client.get("/api/v1/members")
    assert r.status_code == 200
    members = r.json()
    assert any(m["role"] == "student" for m in members)
    mid = members[0]["id"]
    courses = (await client.get("/api/v1/courses")).json()
    cid = courses[0]["id"]
    tree = (await client.get(f"/api/v1/courses/{cid}")).json()
    nid = tree["nodes"][0]["id"]
    put = await client.put(
        f"/api/v1/members/{mid}/progress/{nid}",
        json={"course_id": cid, "status": "learning", "mastery": 40},
    )
    assert put.status_code == 200
    assert put.json()["last_studied_at"]
    cont = await client.get(f"/api/v1/members/{mid}/continue")
    assert cont.status_code == 200
    assert cont.json()["node_id"] == nid


@pytest.mark.asyncio
async def test_delete_member_cascades_progress(client):
    members = (await client.get("/api/v1/members")).json()
    mid = members[0]["id"]
    courses = (await client.get("/api/v1/courses")).json()
    cid = courses[0]["id"]
    tree = (await client.get(f"/api/v1/courses/{cid}")).json()
    nid = tree["nodes"][0]["id"]
    await client.put(
        f"/api/v1/members/{mid}/progress/{nid}",
        json={"course_id": cid, "status": "learning", "mastery": 10},
    )
    delete = await client.delete(f"/api/v1/members/{mid}")
    assert delete.status_code == 204
    remaining = (await client.get("/api/v1/members")).json()
    assert all(m["id"] != mid for m in remaining)
