# Course + Progress + Members Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 本机 SQLite 持久化课程/成员/节点进度，提供 REST API，主界面最小接入。

**Architecture:** FastAPI + SQLAlchemy async + aiosqlite；lifespan 初始化 DB 并在空库种子；前端 fetch `/api/v1`；当前成员存 localStorage。

**Tech Stack:** Python 3.10+、FastAPI、SQLAlchemy 2、aiosqlite、pytest+httpx（API 测）、现有 web 原型。

## Global Constraints

- Spec: `docs/specs/2026-08-01-course-progress-members-design.md`
- 无登录；成员本机多档案
- 空库种子课程+默认成员；之后以 DB 为准
- 进度：node 级 status/mastery/last_studied_at
- DB: `data/family_learning.db`（gitignore）

---

### Task 1: DB 模型 + 种子 + 核心 API

**Files:**
- Create: `app/db.py`, `app/models/*.py`, `app/schemas/*.py`, `app/api/members.py`, `courses.py`, `progress.py`
- Create: `app/seed/courses.json`（从现有 COURSES 导出）+ `app/seed/load.py`
- Modify: `app/main.py`（lifespan、挂载 routers；StaticFiles 仍在路由后）
- Modify: `app/config.py`（DATA_DIR, DB_PATH）
- Modify: `pyproject.toml`（依赖）
- Create: `tests/test_api_members_progress.py`（httpx AsyncClient）
- Modify: `.gitignore`（`data/`）

- [ ] **Step 1: 导出种子 JSON**

编写一次性脚本或手工：将 `web/courses-data.js` 的 COURSES 转为 `app/seed/courses.json`：

```json
{
  "courses": [
    {
      "id": "...",
      "title": "...",
      "subject": null,
      "nodes": [
        {
          "id": "...",
          "parent_id": null,
          "title": "...",
          "description": "",
          "sort_order": 0,
          "child_groups": [{"relation": "sequence", "childIds": ["..."]}]
        }
      ]
    }
  ]
}
```

保证 node id 全局唯一（冲突则加 `courseId:` 前缀）。

- [ ] **Step 2: 写失败的 API 测试**

```python
# tests/test_api_members_progress.py
import pytest
from httpx import ASGITransport, AsyncClient
from app.main import app

@pytest.fixture
async def client(tmp_path, monkeypatch):
    monkeypatch.setenv("FAMILY_LEARNING_DATA_DIR", str(tmp_path))
    # ensure app uses tmp db — implement config override
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac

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
```

- [ ] **Step 3: 实现 db/models/seed/routers 至测试通过**

要点：
- `init_db` + seed if empty
- routers included **before** StaticFiles mount
- DELETE member cascades progress

- [ ] **Step 4: 跑测**

```bash
cd family-learning
.venv/bin/pip install -e ".[dev]"  # or add pytest httpx pytest-asyncio to deps
.venv/bin/pytest tests/test_api_members_progress.py -q
```

- [ ] **Step 5: Commit**

```bash
git add app tests pyproject.toml .gitignore app/seed
git commit -m "$(cat <<'EOF'
feat: add SQLite courses, members, and progress APIs

EOF
)"
```

---

### Task 2: 前端接入主界面

**Files:**
- Modify: `web/index.html`（或抽 `web/api.js`）
- Optional: 小样式：成员条、进度控件

- [ ] **Step 1: `web/api.js`**

```js
const API = '/api/v1';
export async function listMembers() { return (await fetch(`${API}/members`)).json(); }
export async function listCourses() { return (await fetch(`${API}/courses`)).json(); }
export async function getCourse(id) { return (await fetch(`${API}/courses/${id}`)).json(); }
export async function putProgress(memberId, nodeId, body) {
  return (await fetch(`${API}/members/${memberId}/progress/${nodeId}`, {
    method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)
  })).json();
}
export async function getContinue(memberId) {
  return (await fetch(`${API}/members/${memberId}/continue`)).json();
}
```

- [ ] **Step 2: 改造 index 启动流**

- 用 API 课程列表替换 `COURSES` 常量驱动（保留 seed 文件仅后端用）
- `localStorage.currentMemberId`
- 顶栏成员 select + 简易管理（prompt 增删即可，宜小）
- 右侧/底部：进度 status 按钮 + mastery；「继续学」按钮

- [ ] **Step 3: 手动冒烟**

```bash
./scripts/dev.sh   # or run_service
# 浏览器：切换成员、标记节点、刷新后进度仍在、继续学跳转
```

- [ ] **Step 4: Commit**

```bash
git add web/
git commit -m "$(cat <<'EOF'
feat(web): wire members, courses API, and node progress

EOF
)"
```

---

### Task 3: README + 打包校验 + push

**Files:**
- Modify: `README.md`、`scripts/build.sh`（确保 `app/seed` 进 dist）
- Modify: `family-product.json` validateFiles 如需

- [ ] **Step 1: README 说明 API 与 data 目录**
- [ ] **Step 2: `build.sh` 包含 `app/seed/`**
- [ ] **Step 3: `./scripts/build_and_pack.sh` + pytest**
- [ ] **Step 4: Commit & push**

---

## Spec coverage

| Spec | Task |
| --- | --- |
| SQLite models + seed | 1 |
| Members/Courses/Progress API | 1 |
| Continue | 1 |
| Frontend wire-up | 2 |
| Docs + dist seed | 3 |
