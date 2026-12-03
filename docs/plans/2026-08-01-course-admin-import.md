# Course Admin + Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 全屏课程管理页 + 导入向导（始终新建）+ 源码保存到 SQLite。

**Architecture:** 复用现有 `POST/PUT/DELETE /api/v1/courses`；前端扩展 `source-text.js` 做导入解析与树↔扁平节点互转；`web/course-admin.js` 承载全屏管理 UI；画布源码弹层增加「保存到库」。一期不新增服务端解析器。

**Tech Stack:** FastAPI（已有）、原生 ES modules、现有 `web/index.html`、pytest+httpx、可选 Node 无（解析测用 pytest 调不起 JS 时改用手工样例 + API 往返测）。

## Global Constraints

- Spec: `docs/specs/2026-08-01-course-admin-import-design.md`
- 导入**始终新建**课程，永不覆盖
- UI：**全屏管理页**（`#course-admin` overlay），非侧栏控制台
- 解析：前端 `source-text.js`；入库走 `POST/PUT /courses`
- 删除课程须强确认（文案写明进度一并删除）
- 中文 UI 文案

## File map

| 文件 | 职责 |
| --- | --- |
| `web/api.js` | `createCourse` / `updateCourse` / `deleteCourse` |
| `web/source-text.js` | `parseImportCourseText`、`treeToApiNodes`、`prefixNodeIds` |
| `web/course-admin.js` | 全屏管理页逻辑（列表/新建/导入向导/详情） |
| `web/index.html` | 入口按钮、挂载 `#course-admin` DOM/CSS、源码「保存到库」、刷新课程列表 |
| `tests/test_api_courses_crud.py` | 课程 CRUD + 导入形态 POST 往返 |
| `README.md` | 一小节到「管理课程 / 导入」 |

---

### Task 1: API 客户端 + 课程 CRUD 测试

**Files:**
- Modify: `web/api.js`
- Create: `tests/test_api_courses_crud.py`

**Interfaces:**
- Produces (JS):
  - `createCourse(body: object): Promise<CourseDetail>`
  - `updateCourse(id: string, body: object): Promise<CourseDetail>`
  - `deleteCourse(id: string): Promise<null>`
- Consumes: 已有 `POST/PUT/DELETE /api/v1/courses`

- [ ] **Step 1: 写失败的 API 测试**

```python
# tests/test_api_courses_crud.py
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
```

- [ ] **Step 2: 跑测试确认基线**

Run: `cd family-learning && .venv/bin/pytest tests/test_api_courses_crud.py -q`

Expected: FAIL 若引擎未就绪则修好 fixture；若 API 已通则两测 PASS（后端已实现 CRUD）。本任务以**确认后端契约**为主；若 `PUT` 不传 `nodes` 却清空节点，则先修 `app/api/courses.py`（当前实现仅在 `body.nodes is not None` 时替换，应已正确）。

- [ ] **Step 3: 补前端 API 封装**

在 `web/api.js` 末尾追加：

```js
export async function createCourse(body) {
  return jsonOrThrow(await fetch(`${API}/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function updateCourse(id, body) {
  return jsonOrThrow(await fetch(`${API}/courses/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function deleteCourse(id) {
  return jsonOrThrow(await fetch(`${API}/courses/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  }));
}
```

- [ ] **Step 4: 再跑测试确认 PASS**

Run: `.venv/bin/pytest tests/test_api_courses_crud.py -q`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add web/api.js tests/test_api_courses_crud.py
git commit -m "$(cat <<'EOF'
feat: add course CRUD client helpers and API tests

EOF
)"
```

---

### Task 2: 导入解析 + 树转 API nodes

**Files:**
- Modify: `web/source-text.js`
- Create: `web/source-text-import.test.html`（可选手动页）或在注释中附样例；优先用 **Node 不可用时** 的轻量验证：在浏览器 console / 管理页预览步骤验证。为可自动化，增加 `scripts/check_import_parse.mjs` 若项目无 Node 测试框架则跳过自动化，改为 Task 3 手工验收。

本仓库前端无 jest；用**纯函数 + 文档样例**，并在 Task 3 UI 预览步强制覆盖。额外：把关键转换逻辑写清楚，便于人工核对。

**Interfaces:**
- Produces:
  - `parseImportCourseText(text: string): { suggestedTitle: string, suggestedId: string|null, root: object, warnings: string[] }`
  - `treeToApiNodes(root: object): Array<{id, parent_id, title, description, sort_order, child_groups}>`
  - `prefixNodeIds(root: object, prefix: string): object`（深拷贝并改 id；资源不动）
- Consumes: 现有 `parseCoursesText` 内部模式（可抽公共行解析）

- [ ] **Step 1: 实现 `treeToApiNodes`**

在 `web/source-text.js` 追加（与 `index.html` 的 `flattenTree` 字段对齐，但输出 API snake_case）：

```js
export function treeToApiNodes(root) {
  const nodes = [];
  let order = 0;
  function walk(n, parentId) {
    const groups = normalizeGroups(n);
    nodes.push({
      id: n.id,
      parent_id: parentId,
      title: n.title || '',
      description: n.desc || '',
      sort_order: order++,
      child_groups: groups.map((g) => ({
        relation: g.relation,
        childIds: (g.children || []).map((c) => c.id)
      }))
    });
    groups.forEach((g) => {
      (g.children || []).forEach((c) => walk(c, n.id));
    });
  }
  walk(root, null);
  return nodes;
}
```

- [ ] **Step 2: 实现 `prefixNodeIds`**

```js
export function prefixNodeIds(root, prefix) {
  const map = new Map();
  function collect(n) {
    const nid = String(n.id || '');
    if (!nid.startsWith(prefix)) map.set(nid, `${prefix}${nid}`);
    else map.set(nid, nid);
    (n.children || []).forEach(collect);
    (n.childGroups || []).forEach((g) => (g.children || []).forEach(collect));
  }
  function clone(n) {
    const id = map.get(String(n.id || '')) || String(n.id || '');
    const groups = normalizeGroups(n).map((g) => ({
      relation: g.relation,
      children: (g.children || []).map(clone)
    }));
    const node = {
      id,
      title: n.title,
      desc: n.desc || '',
      resources: n.resources ? n.resources.map((r) => ({ ...r })) : [],
      childGroups: groups,
      children: groups.flatMap((g) => g.children)
    };
    node.childRelation = groups.length === 1
      ? groups[0].relation
      : (groups.length ? 'mixed' : null);
    return node;
  }
  collect(root);
  return clone(root);
}
```

- [ ] **Step 3: 实现 `parseImportCourseText`**

行为：
1. 去掉仅说明用的 `#` 注释行（不含 `·` 课头的 `# ...`）。
2. 若存在 `# 标题 · id`：记录 `suggestedTitle`/`suggestedId`，**不**校验 id 是否已在库。
3. 若无课头：注入虚拟课头 `# 未命名课程 · import-temp`，再解析。
4. 内部可临时构造 `courses = [{ id: courseId }]` 调用现有解析逻辑，或复制 `parseCoursesText` 循环并去掉「未知课程 id」「缺少课程」校验。
5. 返回单个 `root`（`finalizeTree` 后）+ `warnings`（如缺 id 已 autoId）。

推荐实现方式——抽出内部 `_parseOneCourse(text, { requireKnownId: false })`，让 `parseCoursesText` 与 `parseImportCourseText` 共用：

```js
export function parseImportCourseText(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let suggestedTitle = '未命名课程';
  let suggestedId = null;
  let bodyLines = [];
  for (const raw of lines) {
    const courseHead = raw.match(/^#\s+(.+?)\s*·\s*([a-zA-Z0-9_-]+)\s*$/);
    if (courseHead) {
      suggestedTitle = courseHead[1].trim() || suggestedTitle;
      suggestedId = courseHead[2];
      continue;
    }
    if (raw.trim().startsWith('#')) continue; // 说明注释
    bodyLines.push(raw);
  }
  const tempId = suggestedId || 'import-temp';
  const wrapped = `# ${suggestedTitle} · ${tempId}\n` + bodyLines.join('\n');
  // 使用允许未知 id 的解析：构造伪 courses 列表
  const fakeCourses = [{ id: tempId, name: suggestedTitle, trees: [{ root: null }] }];
  const parsed = parseCoursesTextAllowNew(wrapped, fakeCourses);
  const root = parsed[tempId];
  if (!root) throw new Error('未能解析出根节点');
  const warnings = [];
  if (!suggestedId) warnings.push('未写课程头，将使用自动生成的课程 id');
  return { suggestedTitle, suggestedId, root, warnings };
}
```

其中 `parseCoursesTextAllowNew` = 复制 `parseCoursesText`，仅改两处：
- 课头处：`if (!courses.find(...))` → 若 `allowUnknown` 则 `courses.push({ id })` 或忽略校验
- 结尾 `missing` 校验：导入模式只要求 `byCourse[tempId]` 存在

为少改行为，最小补丁：在 `parseCoursesText(text, courses, options = {})` 增加第三参 `{ allowUnknownCourseIds: false, requireAllCourses: true }`。

```js
// 课头分支内：
if (!courses.find((c) => c.id === currentCourseId)) {
  if (!options.allowUnknownCourseIds) {
    throw new Error(`第 ${lineNo} 行：未知课程 id「${currentCourseId}」`);
  }
}
// 结尾：
if (options.requireAllCourses !== false) {
  const missing = courses.filter((c) => !byCourse[c.id]);
  if (missing.length) {
    throw new Error(`缺少课程：${missing.map((c) => c.id).join(', ')}`);
  }
}
```

`parseImportCourseText` 调用：

```js
parseCoursesText(wrapped, [{ id: tempId }], {
  allowUnknownCourseIds: true,
  requireAllCourses: false
});
```

- [ ] **Step 4: 手工核对样例**

样例输入：

```text
# 秦史入门 · qin-intro
[root] 秦史入门 | 总览
  @[sequence]
  [s1] 统一 | 前 221
  [s2] 制度 | 郡县
  @[parallel]
  [p1] 人物 | 始皇
```

期望：`treeToApiNodes` 得到 5 个节点；根 `child_groups` 含 sequence 两组 id + parallel 一组。

在浏览器打开管理页预览，或临时：

```bash
# 若有 node：
node --input-type=module -e "
import { parseImportCourseText, treeToApiNodes } from './web/source-text.js';
const t = \`# 秦史入门 · qin-intro
[root] 秦史入门
  @[sequence]
  [s1] 统一
  [s2] 制度
\`;
const r = parseImportCourseText(t);
console.log(treeToApiNodes(r.root).map(n => n.id));
"
```

Expected: 打印含 `root,s1,s2`（或带前缀前的原 id）

- [ ] **Step 5: Commit**

```bash
git add web/source-text.js
git commit -m "$(cat <<'EOF'
feat: add import parser and tree-to-API node helpers

EOF
)"
```

---

### Task 3: 全屏课程管理页 UI

**Files:**
- Create: `web/course-admin.js`
- Modify: `web/index.html`（CSS + DOM + 入口 + 刷新钩子）

**Interfaces:**
- Consumes: `listCourses`, `getCourse`, `createCourse`, `updateCourse`, `deleteCourse`, `parseImportCourseText`, `treeToApiNodes`, `prefixNodeIds`, `serializeCourse`（或从 detail 节点重建只读预览）
- Produces: `mountCourseAdmin({ getAdaptHooks })`  
  - `onOpenLearning(courseId)`：关闭管理页、刷新 `COURSES`、`selectCourse(courseId)`
  - `refreshCourseList()`：重新 `listCourses` + 必要时 `getCourse`

- [ ] **Step 1: 在 `index.html` 增加管理入口与全屏壳**

侧栏 `aside.courses` 内、`#course-list` 下方加：

```html
<button type="button" id="btn-course-admin" class="admin-entry">管理课程</button>
```

`</body>` 前、`src-overlay` 旁增加：

```html
<div class="admin-overlay" id="course-admin" aria-hidden="true">
  <div class="admin-shell" role="dialog" aria-labelledby="admin-title">
    <header class="admin-head">
      <h2 id="admin-title">课程管理</h2>
      <button type="button" id="admin-back">返回学习</button>
    </header>
    <div class="admin-body">
      <aside class="admin-list-pane">
        <div class="admin-list-tools">
          <input type="search" id="admin-search" placeholder="搜索课程…" />
          <button type="button" id="admin-new">新建</button>
          <button type="button" id="admin-import" class="accent">导入</button>
        </div>
        <div id="admin-course-list"></div>
      </aside>
      <section class="admin-detail-pane" id="admin-detail">
        <p class="admin-empty">选择左侧课程，或新建 / 导入</p>
      </section>
    </div>
  </div>
</div>

<!-- 导入向导 -->
<div class="admin-modal" id="import-wizard" aria-hidden="true">
  <div class="admin-modal-panel" role="dialog" aria-labelledby="import-title">
    <h3 id="import-title">导入课程</h3>
    <div id="import-step-body"></div>
    <div class="admin-modal-actions">
      <button type="button" id="import-prev">上一步</button>
      <button type="button" id="import-next" class="accent">下一步</button>
      <button type="button" id="import-cancel">取消</button>
    </div>
  </div>
</div>
```

CSS（贴在现有 `<style>`）：全屏 `position:fixed; inset:0; z-index:80; background:...`；两栏布局；与现有绿松色变量一致，**不要**另起紫色主题。

- [ ] **Step 2: 实现 `web/course-admin.js`**

核心 API：

```js
export function mountCourseAdmin({
  rootEl,
  wizardEl,
  api,
  parseImportCourseText,
  treeToApiNodes,
  prefixNodeIds,
  serializeFromDetail, // (detail) => string
  onOpenLearning,      // async (courseId) => void
  onCoursesChanged     // async () => void  // 刷新侧栏列表
}) { ... return { open, close }; }
```

行为清单：
1. `open()`：`listCourses` → 渲染左栏；显示 overlay  
2. 搜索过滤 title  
3. 选中项：`getCourse` → 右栏表单（title/subject）、「保存元数据」「打开学习」「导出源码」「删除」  
4. 新建：`prompt` 或内联小表单 → `createCourse({ title, subject, nodes:[{id:`${id}:root`, title, parent_id:null, sort_order:0, child_groups:[]}] })`，id = `course-` + 8 位随机  
5. 删除：`confirm('将删除课程及其全部进度，且不可恢复。确定？')` → `deleteCourse`  
6. 导出：`serializeFromDetail(detail)` → 下载 `blob` `.txt` 或复制  
7. 导入向导三步状态机 `step=1|2|3`：  
   - 1：textarea + file input  
   - 2：`parseImportCourseText`；失败显示错误；成功显示节点数 + 源码预览 + warnings  
   - 3：title/subject 可编辑 → 生成 `courseId = 'imp-' + random`；`root2 = prefixNodeIds(root, courseId + ':')`；`POST createCourse`；成功后 `onCoursesChanged` + 可选打开学习  

- [ ] **Step 3: 在 `index.html` 接线**

```js
import { createCourse, updateCourse, deleteCourse } from './api.js';
import {
  parseImportCourseText,
  treeToApiNodes,
  prefixNodeIds,
  serializeCourse
} from './source-text.js';
import { mountCourseAdmin } from './course-admin.js';

async function reloadCourseSummaries() {
  const summaries = await listCourses();
  // 保留已加载的 trees；合并 title/subject/nodeCount
  const byId = Object.fromEntries(COURSES.map((c) => [c.id, c]));
  COURSES = summaries.map((s) => {
    const prev = byId[s.id];
    if (prev?.trees?.[0]?.root) {
      return { ...prev, name: s.title, grade: s.subject || '', nodeCount: s.node_count };
    }
    return {
      id: s.id,
      name: s.title,
      grade: s.subject || '',
      color: '#3ecf8e',
      treeColor: 0x3ecf8e,
      nodeCount: s.node_count,
      trees: null
    };
  });
  renderCourseList();
}

const courseAdmin = mountCourseAdmin({
  rootEl: document.getElementById('course-admin'),
  wizardEl: document.getElementById('import-wizard'),
  api: { listCourses, getCourse, createCourse, updateCourse, deleteCourse },
  parseImportCourseText,
  treeToApiNodes,
  prefixNodeIds,
  serializeFromDetail(detail) {
    const adapted = adaptCourseDetail(detail);
    return serializeCourse(adapted);
  },
  async onOpenLearning(courseId) {
    courseAdmin.close();
    await reloadCourseSummaries();
    await selectCourse(courseId);
  },
  async onCoursesChanged() {
    await reloadCourseSummaries();
  }
});
document.getElementById('btn-course-admin').addEventListener('click', () => courseAdmin.open());
```

- [ ] **Step 4: 手工验收**

Run: `./scripts/dev.sh` → 打开 http://127.0.0.1:18028/

验收：
1. 点「管理课程」全屏出现；「返回学习」关闭  
2. 新建一门课，侧栏出现  
3. 导入上述秦史样例，列表多一门，打开学习能出树  
4. 删除新建课，列表消失  

- [ ] **Step 5: Commit**

```bash
git add web/course-admin.js web/index.html
git commit -m "$(cat <<'EOF'
feat: add full-screen course admin and import wizard

EOF
)"
```

---

### Task 4: 源码弹层「保存到库」

**Files:**
- Modify: `web/index.html`（源码区按钮与 `applySource` / 新 `saveSourceToDb`）

**Interfaces:**
- Consumes: `parseCoursesText`（当前课）、`treeToApiNodes`、`updateCourse`、`serializeCourse`

- [ ] **Step 1: UI**

源码头 actions 增加：

```html
<button type="button" id="src-save-db" class="primary" disabled>保存到库</button>
```

副标题改为：`当前课程的纯文字知识结构 · 可保存到库`

- [ ] **Step 2: 实现保存**

```js
async function saveSourceToDb() {
  try {
    const course = currentCourse();
    if (!course?.trees?.[0]) {
      setSrcStatus('课程尚未加载完成', 'err');
      return;
    }
    const parsed = parseCoursesText(srcEdit.value, [course]);
    applyParsedToCourses([course], DATA_META, parsed);
    const root = course.trees[0].root;
    const nodes = treeToApiNodes(root);
    // 资源写入 meta.resources
    const resources = {};
    function collectRes(n) {
      if (n.resources?.length) resources[n.id] = n.resources;
      (n.children || []).forEach(collectRes);
    }
    collectRes(root);
    const meta = { ...(course.meta || {}), resources };
    await updateCourse(course.id, {
      title: course.name,
      subject: course.grade || null,
      source_text: srcEdit.value,
      meta,
      nodes
    });
    await selectCourse(course.id);
    const text = serializeCourse(course);
    srcView.textContent = text;
    srcEdit.value = text;
    setSrcStatus(`已保存「${course.name}」到库，视图已刷新。`, 'ok');
  } catch (err) {
    setSrcStatus(err.message || String(err), 'err');
  }
}
```

编辑模式时启用 `src-save-db`（与 `src-apply` 相同）。

「应用到树」保持仅内存；「保存到库」= 应用 + PUT。

- [ ] **Step 3: 验收**

1. 打开一门课 → 源码 → 编辑改某节点标题 → 保存到库 → 刷新浏览器 → 标题仍在  
2. 确认进度：改树结构后该课旧节点进度被清空（与 API 行为一致）

- [ ] **Step 4: Commit**

```bash
git add web/index.html
git commit -m "$(cat <<'EOF'
feat: persist source-text edits to course database

EOF
)"
```

---

### Task 5: README 与收尾

**Files:**
- Modify: `README.md`
- Modify: `docs/specs/2026-08-01-course-admin-import-design.md`（状态保持「已批准」；可注「已实现」若完成）

- [ ] **Step 1: README 增加「课程管理」小节**

在合适小节写：

```markdown
## 课程管理

侧栏「管理课程」打开全屏管理页：新建、导入（始终新建一门课）、重命名、删除、导出源码。
画布「源码」可编辑当前课并「保存到库」。
导入格式见源码弹层顶部规则（2 空格缩进、`[id] 标题 | 简介`、`@[sequence]|@[parallel]`）。
```

- [ ] **Step 2: 跑全量测试**

Run: `.venv/bin/pytest tests/ -q`  
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add README.md docs/specs/2026-08-01-course-admin-import-design.md
git commit -m "$(cat <<'EOF'
docs: document course admin and import workflow

EOF
)"
```

---

## Self-review (plan vs spec)

| Spec 要求 | Task |
| --- | --- |
| 全屏管理页入口/返回 | T3 |
| 列表搜索、新建、导入 | T3 |
| 详情：改名/学科/导出/删除/打开学习 | T3 |
| 导入三步、始终 POST 新建 | T3 + T2 |
| 节点 id 前缀防冲突 | T2 `prefixNodeIds` |
| 源码保存到库 | T4 |
| API create/update/delete 客户端 | T1 |
| 非目标：覆盖导入、zip、拖拽编树 | 未纳入 |

无 TBD/placeholder 步骤；类型名与 `CourseCreate`/`NodeIn` 一致（`childIds`）。
