# Fishbone View Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a toggleable SVG “timeline fishbone” view beside the existing Three.js tree, sharing focus / panel / resources.

**Architecture:** Extract pure layout + SVG render into `fishbone-view.js`. `index.html` owns `viewMode`, swaps `#c` vs `#fishbone-host`, and calls `renderFishbone()` whenever focus/course/source changes while in fishbone mode. Data still comes from `flattenTree` (`childGroups`).

**Tech Stack:** Vanilla ES modules, SVG DOM, existing Three.js tree (unchanged semantics), Node built-in test runner for layout unit tests.

## Global Constraints

- Prototype path: `family-learning/`
- Layout: timeline fish — head left, spine right (spec B)
- Depth: focus root + direct child groups only
- Click = `setFocus` (same as 3D)
- Do not change `courses-data` / source-text formats
- No git repo in workspace — skip commit steps (mark N/A)

## File Structure

| File | Responsibility |
| --- | --- |
| `fishbone-view.js` | `layoutFishbone`, `mountFishbone`, pan/zoom helpers |
| `fishbone-view.test.js` | Layout unit tests (Node) |
| `index.html` | Mode toggle UI, host element, wire focus/course/source |

---

### Task 1: Fishbone layout (pure function + tests)

**Files:**
- Create: `family-learning/fishbone-view.js`
- Create: `family-learning/fishbone-view.test.js`

**Interfaces:**
- Produces:
  - `layoutFishbone({ flat, focusId, width, height }) → { rootId, nodes, links, viewBox }`
  - `nodes`: `{ id, title, x, y, role: 'head'|'sequence'|'parallel', order?: number }[]`
  - `links`: `{ fromId, toId, kind: 'spine'|'rib' }[]`

- [x] **Step 1: Write failing tests**

```js
// fishbone-view.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutFishbone } from './fishbone-view.js';

const flat = [
  { id: 'h2g', parentId: 'p', title: '秦的统一', childGroups: [
    { relation: 'sequence', childIds: ['h3j1', 'h3j2'] },
    { relation: 'parallel', childIds: ['h3j3'] }
  ], childIds: ['h3j1', 'h3j2', 'h3j3'] },
  { id: 'h3j1', parentId: 'h2g', title: '统一措施', childGroups: [], childIds: [], siblingIndex: 0, parentChildRelation: 'sequence', groupIndex: 0 },
  { id: 'h3j2', parentId: 'h2g', title: '中央集权', childGroups: [], childIds: [], siblingIndex: 1, parentChildRelation: 'sequence', groupIndex: 0 },
  { id: 'h3j3', parentId: 'h2g', title: '北击匈奴', childGroups: [], childIds: [], siblingIndex: 0, parentChildRelation: 'parallel', groupIndex: 1 },
  { id: 'p', parentId: null, title: '根', childGroups: [{ relation: 'parallel', childIds: ['h2g'] }], childIds: ['h2g'] }
];

test('head is focus root; sequence on spine left-to-right; parallel is rib', () => {
  const L = layoutFishbone({ flat, focusId: 'h2g', width: 800, height: 400 });
  assert.equal(L.rootId, 'h2g');
  const head = L.nodes.find(n => n.id === 'h2g');
  const a = L.nodes.find(n => n.id === 'h3j1');
  const b = L.nodes.find(n => n.id === 'h3j2');
  const c = L.nodes.find(n => n.id === 'h3j3');
  assert.equal(head.role, 'head');
  assert.equal(a.role, 'sequence');
  assert.equal(b.role, 'sequence');
  assert.equal(c.role, 'parallel');
  assert.ok(a.x < b.x);
  assert.ok(head.x < a.x);
  assert.ok(L.links.some(l => l.kind === 'spine' && l.toId === 'h3j1'));
  assert.ok(L.links.some(l => l.kind === 'rib' && l.toId === 'h3j3'));
});

test('null focusId uses course root', () => {
  const L = layoutFishbone({ flat, focusId: null, width: 800, height: 400 });
  assert.equal(L.rootId, 'p');
});
```

- [x] **Step 2: Run tests — expect FAIL**

Run: `cd .superpowers/brainstorm/learning-prototype && node --test fishbone-view.test.js`  
Expected: FAIL (module missing or export missing)

- [x] **Step 3: Implement `layoutFishbone`**

```js
// fishbone-view.js — core rules
// 1) rootId = focusId || flat node with !parentId
// 2) Place head at left-center
// 3) For each sequence group child: place on horizontal spine to the right (ordered)
// 4) For each parallel group child: alternate above/below as ribs from head (or from attachment on spine if later needed; v1 attach parallel ribs to head)
// 5) Only direct children of rootId
// 6) Build spine links: head→first seq, then seq→seq; rib links: head→each parallel
```

Parallel ribs attach to **head** in v1 (matches mixed example 秦的统一). Sequence nodes sit on spine.

- [x] **Step 4: Run tests — expect PASS**

Run: `node --test fishbone-view.test.js`  
Expected: PASS

- [ ] **Step 5: Commit** — N/A (no git repo)

---

### Task 2: SVG mount + pan/zoom + click

**Files:**
- Modify: `family-learning/fishbone-view.js`

**Interfaces:**
- Consumes: `layoutFishbone`
- Produces: `mountFishbone(hostEl, { flat, focusId, onNodeClick }) → { update, destroy }`
  - `update(next)` re-layouts with new flat/focusId
  - click on `[data-node-id]` → `onNodeClick(id)`
  - wheel zoom + drag pan on SVG `<g class="fb-world">`

- [x] **Step 1: Implement `mountFishbone`**

Draw:
- spine line through head + sequence nodes
- rib lines for parallel
- circles + labels (sequence prefix ①② via existing order)
- head fill `#1f6f5b`, sequence `#2a8f6e`, parallel `#c4a35a`

- [x] **Step 2: Smoke via Node import**

Run: `node --input-type=module -e "import { mountFishbone } from './fishbone-view.js'; console.log(typeof mountFishbone)"`  
Expected: `function`

- [ ] **Step 3: Commit** — N/A

---

### Task 3: Wire mode toggle into `index.html`

**Files:**
- Modify: `family-learning/index.html`

**Interfaces:**
- Consumes: `mountFishbone` from `./fishbone-view.js`
- Produces: `viewMode`, `setViewMode(mode)`, `refreshFishboneIfNeeded()`

- [x] **Step 1: Markup + CSS**

Inside `#canvas-host`, after canvas:

```html
<div id="fishbone-host" hidden></div>
```

In `.btns`, add:

```html
<button type="button" id="btn-mode-tree" class="mode on">3D 树</button>
<button type="button" id="btn-mode-fish">鱼骨</button>
```

CSS: `#fishbone-host` absolute fill, z-index 1; when fishbone mode `#c { visibility:hidden }` or `display:none`; mode button `.on` accent.

- [x] **Step 2: Import + state**

```js
import { mountFishbone } from './fishbone-view.js';
let viewMode = 'tree';
let fishboneApi = null;
```

- [x] **Step 3: `setViewMode` / refresh**

```js
function refreshFishboneIfNeeded() {
  if (viewMode !== 'fishbone') return;
  const host = document.getElementById('fishbone-host');
  if (!fishboneApi) {
    fishboneApi = mountFishbone(host, {
      flat,
      focusId,
      onNodeClick: (id) => setFocus(id)
    });
  } else {
    fishboneApi.update({ flat, focusId });
  }
}

function setViewMode(mode) {
  viewMode = mode === 'fishbone' ? 'fishbone' : 'tree';
  const host = document.getElementById('fishbone-host');
  const canvas = document.getElementById('c');
  const treeOn = viewMode === 'tree';
  host.hidden = treeOn;
  canvas.style.display = treeOn ? 'block' : 'none';
  controls.enabled = treeOn;
  document.getElementById('btn-mode-tree').classList.toggle('on', treeOn);
  document.getElementById('btn-mode-fish').classList.toggle('on', !treeOn);
  document.getElementById('tips').textContent = treeOn
    ? '左右旋转 · 上下平移（不改视角）· 点击聚焦子树'
    : '拖动画布平移 · 滚轮缩放 · 点击节点聚焦下钻';
  if (!treeOn) refreshFishboneIfNeeded();
}
```

- [x] **Step 4: Hook lifecycle**

Call `refreshFishboneIfNeeded()` at end of:
- `setFocus`
- `clearFocus`
- `selectCourse` (after tree built / flat assigned)
- `applySource` success path (after `selectCourse`)

- [x] **Step 5: Manual check**

Open `http://127.0.0.1:62597/index.html` → 历史 → 鱼骨 → 应见课程根鱼骨；聚焦到秦的统一（可先 3D 点进再切鱼骨，或鱼骨逐级点）→ 脊/刺符合验收。

- [ ] **Step 6: Commit** — N/A

---

### Task 4: Focus helpers when mesh path is awkward + polish

**Files:**
- Modify: `family-learning/index.html`

- [x] **Step 1: Make `setFocus` / `clearFocus` panel-safe in fishbone**

If `nodeById[id]` missing, still set `focusId`, update chrome, `showNodeFromFlat(id)`, refresh fishbone. Prefer keeping 3D tree built in background so meshes exist; if `frameSubtree` runs in fishbone mode, skip camera lerp when `viewMode === 'fishbone'`.

- [x] **Step 2: `showNodeFromFlat`**

Build a minimal userData-like object from `flat` entry for panel when mesh absent; or always use flat fields in `showNode` path for fishbone clicks.

- [x] **Step 3: Verify acceptance from spec**

Checklist:
1. Toggle default 3D
2. 秦的统一 mixed groups
3. Click drill + 返回上级
4. Mode switch keeps focus
5. Source apply refreshes fishbone

- [ ] **Step 4: Commit** — N/A

---

## Spec coverage (self-review)

| Spec item | Task |
| --- | --- |
| Toggle 3D / fishbone | Task 3 |
| Timeline fish head-left | Task 1 |
| sequence spine / parallel ribs | Task 1 |
| focus + direct children only | Task 1 |
| click = setFocus | Task 2–3 |
| shared panel / sheet | Task 3–4 |
| source apply refresh | Task 3 |
| no data model change | (none) |
| pan/zoom SVG | Task 2 |
| 秦的统一 acceptance | Task 1 test + Task 3 manual |

## Placeholder scan

None intentional. Commit steps marked N/A due to missing `.git`.
