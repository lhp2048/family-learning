import pytest
from httpx import ASGITransport, AsyncClient
from app.main import app


@pytest.fixture
async def client(tmp_path, monkeypatch):
    monkeypatch.setenv("FAMILY_LEARNING_DATA_DIR", str(tmp_path))
    from app.db import init_db, reset_engine
    from app.seed.load import seed_if_empty

    reset_engine()
    await init_db()
    await seed_if_empty()
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        yield ac
    reset_engine()


@pytest.mark.asyncio
async def test_create_update_delete_course(client):
    body = {
        "id": "import-demo-1",
        "title": "导入演示",
        "subject": "历史",
        "source_text": "# 导入演示 · import-demo-1\n[root] 导入演示\n",
        "nodes": [
            {
                "id": "import-demo-1:root",
                "parent_id": None,
                "title": "导入演示",
                "description": "",
                "sort_order": 0,
                "child_groups": [],
            }
        ],
    }
    r = await client.post("/api/v1/courses", json=body)
    assert r.status_code == 201
    assert r.json()["title"] == "导入演示"
    assert len(r.json()["nodes"]) == 1

    u = await client.put(
        "/api/v1/courses/import-demo-1",
        json={"title": "导入演示改名", "subject": "历史"},
    )
    assert u.status_code == 200
    assert u.json()["title"] == "导入演示改名"
    # nodes 未传，应保留
    assert len(u.json()["nodes"]) == 1

    d = await client.delete("/api/v1/courses/import-demo-1")
    assert d.status_code == 204
    g = await client.get("/api/v1/courses/import-demo-1")
    assert g.status_code == 404


@pytest.mark.asyncio
async def test_put_replaces_nodes_and_clears_progress(client):
    members = (await client.get("/api/v1/members")).json()
    mid = members[0]["id"]
    courses = (await client.get("/api/v1/courses")).json()
    cid = courses[0]["id"]
    tree = (await client.get(f"/api/v1/courses/{cid}")).json()
    old_nid = tree["nodes"][0]["id"]
    await client.put(
        f"/api/v1/members/{mid}/progress/{old_nid}",
        json={"course_id": cid, "status": "learning", "mastery": 20},
    )
    new_nodes = [
        {
            "id": f"{cid}:new-root",
            "parent_id": None,
            "title": "新根",
            "description": "",
            "sort_order": 0,
            "child_groups": [],
        }
    ]
    u = await client.put(
        f"/api/v1/courses/{cid}",
        json={"nodes": new_nodes, "source_text": "[new-root] 新根\n"},
    )
    assert u.status_code == 200
    assert len(u.json()["nodes"]) == 1
    assert u.json()["nodes"][0]["id"] == f"{cid}:new-root"
    prog = await client.get(f"/api/v1/members/{mid}/progress?course_id={cid}")
    assert prog.status_code == 200
    assert prog.json() == []
