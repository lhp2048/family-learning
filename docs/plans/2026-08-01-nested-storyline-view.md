# Nested Storyline View Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a toggleable auto-layout nested storyline view beside MindStage / 3D, reading `childGroups` with collapsed nested sequences (①②③) that expand into mini-axes.

**Architecture:** Pure layout in `storyline-layout.js`; SVG mount / pan-zoom / expand UI in `storyline-view.js`. `index.html` extends `viewMode` with `'storyline'`, hosts `#storyline-host`, and refreshes on focus / course / source changes. Expand state lives only in the view (`expandedIds`), never in course data.

**Tech Stack:** Vanilla ES modules, SVG DOM, Node built-in test runner (`node --test`), existing prototype data (`flattenTree` / `flat` with `childGroups`).

## Global Constraints

- Prototype path: `family-learning/`
- Spec: `docs/specs/2026-08-01-nested-storyline-view-design.md`
- Layout: auto-layout only (no drag / no saved coordinates)
- Nested sequence: default ①②③; expand inserts mini-axis **below** the node
- Parallel: alternate above/below side branches from anchor
- Soft nesting depth limit: **8**
- Do not change `courses-data` / source-text formats
- Do not remove MindStage / 3D
- No git repo in workspace — skip commit steps (mark N/A)

## File Structure

| File | Responsibility |
| --- | --- |
| `storyline-layout.js` | `groupsOf`, `layoutStoryline` pure layout |
| `storyline-layout.test.js` | Layout unit tests |
| `storyline-view.js` | `mountStoryline` SVG + pan/zoom + expand + click |
| `index.html` | Mode button, host, CSS, wire `setViewMode` / `setFocus` / course changes |

---

### Task 1: Storyline layout core (main axis + parallel)

**Files:**
- Create: `family-learning/storyline-layout.js`
- Create: `family-learning/storyline-layout.test.js`

**Interfaces:**
- Produces:
  - `groupsOf(node) → { relation: 'sequence'|'parallel', childIds: string[] }[]`
  - `layoutStoryline({ flat, selectedId?, expandedIds?, width, height, maxDepth? }) → Layout`
  - `Layout`:
    ```js
    {
      rootId: string,
      nodes: Array<{
        id, title, x, y, w, h,
        role: 'root'|'sequence'|'parallel',
        order: number|null,       // 1-based within sequence group; null for parallel/root
        depth: number,            // nesting depth of axis (0 = main)
        axisId: string,
        expandable: boolean,      // has nested sequence group(s)
        expanded: boolean,
        deepCapped: boolean,      // hit maxDepth
        selected: boolean
      }>,
      axes: Array<{ id, y, x0, x1, depth }>,
      links: Array<{ fromId, toId, kind: 'spine'|'branch' }>,
      viewBox: string,            // "0 0 W H"
      error: string|null
    }
    ```
  - Expand key = **node id** (expanding a node reveals its sequence childGroups as a mini-axis below)

**Layout rules (v1):**
1. `rootId` = the flat node with `parentId == null` (course root). Always start main axis here.
2. Place root card on main axis (`depth=0`, `axisId='axis:root'`).
3. Walk `groupsOf(root)` in order:
   - `sequence`: place each existing child left→right on main axis (`role:'sequence'`, same `y`, increasing `x`, `order` 1..n). Spine links between consecutive nodes (and root→first).
   - `parallel`: for each existing child, attach as branch above/below alternating (`role:'parallel'`), branch link from **nearest spine anchor** (root if no sequence yet; else last placed sequence sibling in prior groups, or root). Prefer attach from root when the parallel group is at root level.
4. Missing `childIds`: skip + collect warnings internally; do not throw.
5. Card size: `w = max(56, min(120, 14 + title.length * 12))`, `h = 36`. Gap X = 28, branch Y offset = 56.
6. Nested children of placed nodes are **not** placed in Task 1 (Task 2 adds expand). But set `expandable = true` if the node has any sequence group with ≥1 resolvable childId.

- [ ] **Step 1: Write failing tests**

```js
// storyline-layout.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutStoryline, groupsOf } from './storyline-layout.js';

const flat = [
  {
    id: 'h2g', parentId: 'p', title: '秦的统一',
    childGroups: [
      { relation: 'sequence', childIds: ['h3j1', 'h3j2'] },
      { relation: 'parallel', childIds: ['h3j3'] }
    ],
    childIds: ['h3j1', 'h3j2', 'h3j3']
  },
  { id: 'h3j1', parentId: 'h2g', title: '统一措施', childGroups: [], childIds: [] },
  { id: 'h3j2', parentId: 'h2g', title: '中央集权', childGroups: [], childIds: [] },
  { id: 'h3j3', parentId: 'h2g', title: '北击匈奴', childGroups: [], childIds: [] },
  {
    id: 'p', parentId: null, title: '中国史',
    childGroups: [
      { relation: 'sequence', childIds: ['prehistory', 'h2g', 'three'] },
      { relation: 'parallel', childIds: ['culture'] }
    ],
    childIds: ['prehistory', 'h2g', 'three', 'culture']
  },
  { id: 'prehistory', parentId: 'p', title: '史前', childGroups: [], childIds: [] },
  { id: 'three', parentId: 'p', title: '三国', childGroups: [], childIds: [] },
  { id: 'culture', parentId: 'p', title: '文化生活', childGroups: [], childIds: [] }
];

test('groupsOf falls back to childRelation', () => {
  const g = groupsOf({ childIds: ['a'], childRelation: 'sequence' });
  assert.deepEqual(g, [{ relation: 'sequence', childIds: ['a'] }]);
});

test('main sequence shares y and increases x; parallel branches off', () => {
  const L = layoutStoryline({ flat, width: 900, height: 480 });
  assert.equal(L.rootId, 'p');
  const root = L.nodes.find((n) => n.id === 'p');
  const a = L.nodes.find((n) => n.id === 'prehistory');
  const b = L.nodes.find((n) => n.id === 'h2g');
  const c = L.nodes.find((n) => n.id === 'three');
  const par = L.nodes.find((n) => n.id === 'culture');
  assert.ok(root && a && b && c && par);
  assert.equal(a.y, b.y);
  assert.equal(b.y, c.y);
  assert.ok(a.x < b.x && b.x < c.x);
  assert.notEqual(par.y, b.y);
  assert.equal(b.expandable, true);
  assert.equal(b.expanded, false);
  assert.equal(L.nodes.some((n) => n.id === 'h3j1'), false); // nested seq collapsed
  assert.ok(L.links.some((l) => l.kind === 'spine' && l.toId === 'h2g'));
  assert.ok(L.links.some((l) => l.kind === 'branch' && l.toId === 'culture'));
  assert.ok(L.axes.some((ax) => ax.depth === 0));
});

test('missing childId is skipped without throwing', () => {
  const broken = [
    { id: 'r', parentId: null, title: 'R', childGroups: [{ relation: 'sequence', childIds: ['missing', 'ok'] }], childIds: ['missing', 'ok'] },
    { id: 'ok', parentId: 'r', title: 'OK', childGroups: [], childIds: [] }
  ];
  const L = layoutStoryline({ flat: broken, width: 600, height: 300 });
  assert.ok(L.nodes.find((n) => n.id === 'ok'));
  assert.equal(L.nodes.some((n) => n.id === 'missing'), false);
  assert.equal(L.error, null);
});
```

- [ ] **Step 2: Run tests — expect FAIL**

Run: `cd .superpowers/brainstorm/learning-prototype && node --test storyline-layout.test.js`  
Expected: FAIL (module missing or export missing)

- [ ] **Step 3: Implement `groupsOf` + `layoutStoryline` (main axis only)**

```js
// storyline-layout.js — skeleton
export function groupsOf(node) {
  if (!node) return [];
  if (node.childGroups && node.childGroups.length) {
    return node.childGroups.map((g) => ({
      relation: g.relation === 'sequence' ? 'sequence' : 'parallel',
      childIds: Array.isArray(g.childIds) ? g.childIds.slice() : []
    }));
  }
  const ids = Array.isArray(node.childIds) ? node.childIds : [];
  if (!ids.length) return [];
  return [{ relation: node.childRelation === 'sequence' ? 'sequence' : 'parallel', childIds: ids.slice() }];
}

export function layoutStoryline(opts) {
  // build byId from flat
  // find root (parentId == null); if none → return { error: '...', nodes:[], ... }
  // place root; walk groupsOf(root); resolve ids via byId
  // for each placed non-root node: expandable = groupsOf(node).some(g => g.relation==='sequence' && g.childIds.some(id => byId[id]))
  // expanded = expandedIds has node.id
  // Task 1: do not place nested children yet
  // compute axes[0] from min/max x of depth-0 nodes; viewBox from content bbox + padding
}
```

- [ ] **Step 4: Run tests — expect PASS**

Run: `node --test storyline-layout.test.js`  
Expected: PASS

- [ ] **Step 5: Commit** — N/A (no git repo)

---

### Task 2: Expand nested sequence → mini-axis

**Files:**
- Modify: `family-learning/storyline-layout.js`
- Modify: `family-learning/storyline-layout.test.js`

**Interfaces:**
- Consumes: `layoutStoryline` from Task 1
- Extends behavior:
  - When placing any node at `depth < maxDepth` (default 8):
    - Always place its **parallel** child groups as branches (alternate up/down from that node).
    - If `expandedIds` contains `node.id` and it has sequence groups: create mini-axis `axisId = 'axis:' + node.id` at `y = node.y + 80`, place sequence children on it (`depth = node.depth + 1`), spine links along mini-axis, vertical connector from node to mini-axis start conceptually via first child branch/spine from parent (link `kind:'spine'` from parent→first seq child is fine).
    - If not expanded but expandable: leave children unplaced; `expanded=false`.
    - If `node.depth + 1 >= maxDepth` and would expand: set `deepCapped=true`, do not place nested sequence even if expanded.
  - Recurse: expanded children may themselves expand.

- [ ] **Step 1: Add failing tests**

```js
test('expanded node places nested sequence on mini-axis below', () => {
  const L = layoutStoryline({
    flat, width: 900, height: 520, expandedIds: ['h2g']
  });
  const parent = L.nodes.find((n) => n.id === 'h2g');
  const a = L.nodes.find((n) => n.id === 'h3j1');
  const b = L.nodes.find((n) => n.id === 'h3j2');
  const par = L.nodes.find((n) => n.id === 'h3j3');
  assert.ok(parent.expanded);
  assert.ok(a && b);
  assert.ok(a.y > parent.y);
  assert.equal(a.y, b.y);
  assert.ok(a.x < b.x);
  assert.equal(a.depth, 1);
  assert.ok(par);
  assert.notEqual(par.y, a.y);
  assert.ok(L.axes.some((ax) => ax.id === 'axis:h2g' && ax.depth === 1));
});

test('maxDepth caps further expansion', () => {
  const L = layoutStoryline({
    flat, width: 900, height: 520, expandedIds: ['h2g'], maxDepth: 1
  });
  // depth 0 main axis only; h2g.depth is 0; nested would be depth 1 → capped
  assert.equal(L.nodes.some((n) => n.id === 'h3j1'), false);
  assert.equal(L.nodes.find((n) => n.id === 'h2g').deepCapped, true);
});
```

- [ ] **Step 2: Run tests — expect FAIL**

Run: `node --test storyline-layout.test.js`  
Expected: FAIL on new assertions

- [ ] **Step 3: Implement expand / recurse / maxDepth in `layoutStoryline`**

After placing a node on an axis, call `placeChildren(node)`:
- parallel groups → branches
- if expandable && expanded && !capped → new axis below + place sequence children + recurse

When expanding, shift / grow viewBox; later axes must not overlap earlier ones—if needed, push mini-axis `y` further down by scanning occupied y bands (simple: `nextY = max(existing bottoms) + 24`).

- [ ] **Step 4: Run tests — expect PASS**

Run: `node --test storyline-layout.test.js`  
Expected: all PASS

- [ ] **Step 5: Commit** — N/A

---

### Task 3: SVG mount (render + pan/zoom + click + expand)

**Files:**
- Create: `family-learning/storyline-view.js`

**Interfaces:**
- Consumes: `layoutStoryline` from `./storyline-layout.js`
- Produces:
  - `mountStoryline(hostEl, { flat, selectedId?, onNodeClick? }) → { update, destroy }`
  - `update({ flat?, selectedId? })` re-layouts / repaints (keeps `expandedIds`)
  - Click node body → `onNodeClick(id)`
  - Click expand control (`.sl-expand`) → toggle `expandedIds` and repaint; **do not** fire `onNodeClick`
  - Pan: pointer drag on background; zoom: wheel (preventDefault)
  - Destroy removes listeners and clears `hostEl`

**Visual (match design mock):**
- Axes: horizontal line `#5a8f72` (+ simple arrow)
- Nodes: rounded rect cards; sequence/root green fill; parallel amber fill; selected stroke `#fff6c8`
- Expandable collapsed: small text `①②③ ▸` under title (or badge)
- Expanded: `▾`
- `deepCapped`: badge `过深`

- [ ] **Step 1: Implement `mountStoryline`**

```js
// storyline-view.js
import { layoutStoryline } from './storyline-layout.js';

function svgEl(tag, attrs, text) { /* same pattern as fishbone-view.js */ }

export function mountStoryline(hostEl, opts = {}) {
  if (!hostEl) throw new Error('mountStoryline: hostEl required');
  let flat = opts.flat || [];
  let selectedId = opts.selectedId || null;
  const expandedIds = new Set();
  const onNodeClick = opts.onNodeClick || (() => {});

  hostEl.innerHTML = '';
  // absolute inset 0, overflow hidden, touch-action none
  const svg = svgEl('svg', { width: '100%', height: '100%', xmlns: 'http://www.w3.org/2000/svg' });
  const world = svgEl('g', { class: 'sl-world' });
  svg.appendChild(world);
  hostEl.appendChild(svg);

  let scale = 1, tx = 0, ty = 0, dragging = null;

  function paint() {
    const w = hostEl.clientWidth || 800;
    const h = hostEl.clientHeight || 400;
    const L = layoutStoryline({ flat, selectedId, expandedIds, width: w, height: h });
    world.innerHTML = '';
    if (L.error) {
      // draw a single text error in world
      return;
    }
    // draw axes, links, then node groups
    // node group: rect + title text + optional expand hit target with class sl-expand data-node-id
  }

  function onPointerDown(e) { /* pan if target is svg/world background */ }
  function onPointerMove(e) { /* ... */ }
  function onPointerUp() { dragging = null; }
  function onWheel(e) {
    e.preventDefault();
    // zoom toward cursor; clamp scale 0.4..2.5
  }

  svg.addEventListener('pointerdown', onPointerDown);
  svg.addEventListener('pointermove', onPointerMove);
  svg.addEventListener('pointerup', onPointerUp);
  svg.addEventListener('pointerleave', onPointerUp);
  svg.addEventListener('wheel', onWheel, { passive: false });
  svg.addEventListener('click', (e) => {
    const exp = e.target.closest?.('.sl-expand');
    if (exp) {
      const id = exp.getAttribute('data-node-id');
      if (!id) return;
      if (expandedIds.has(id)) expandedIds.delete(id);
      else expandedIds.add(id);
      paint();
      return;
    }
    const node = e.target.closest?.('[data-node-id]');
    if (node && !node.classList.contains('sl-expand')) {
      onNodeClick(node.getAttribute('data-node-id'));
    }
  });

  paint();

  return {
    update(next = {}) {
      if (next.flat) flat = next.flat;
      if ('selectedId' in next) selectedId = next.selectedId;
      paint();
    },
    destroy() {
      svg.removeEventListener('pointerdown', onPointerDown);
      svg.removeEventListener('pointermove', onPointerMove);
      svg.removeEventListener('pointerup', onPointerUp);
      svg.removeEventListener('pointerleave', onPointerUp);
      svg.removeEventListener('wheel', onWheel);
      hostEl.innerHTML = '';
    }
  };
}
```

- [ ] **Step 2: Manual smoke (after Task 4 wiring) — or temporary harness**

Until `index.html` is wired, verify module loads:

Run: `cd .superpowers/brainstorm/learning-prototype && node -e "import('./storyline-view.js').then(m => console.log(typeof m.mountStoryline))"`  
Expected: `function`

- [ ] **Step 3: Commit** — N/A

---

### Task 4: Wire into `index.html`

**Files:**
- Modify: `family-learning/index.html`

**Interfaces:**
- Consumes: `mountStoryline` from `./storyline-view.js`
- Uses existing `flat`, `focusId`, `setFocus`, `setViewMode`, `destroyAltViews`, `refreshActiveMapView`

- [ ] **Step 1: CSS + host + mode button**

In `<style>` near `#mindstage-host`:

```css
#storyline-host {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: none;
  background: radial-gradient(ellipse at 40% 55%, #1a3329, #0b1210 70%);
  overflow: hidden;
}
#canvas-host[data-view="storyline"] #storyline-host { display: block; }
```

In `#canvas-host` after `#mindstage-host`:

```html
<div id="storyline-host" aria-label="嵌套故事线"></div>
```

In `.btns` after MindStage button:

```html
<button type="button" id="btn-mode-storyline" class="mode" data-mode="storyline">故事线</button>
```

- [ ] **Step 2: Import + state + refresh helpers**

Where `mountMindStage` is imported, add:

```js
import { mountStoryline } from './storyline-view.js';
```

Add `let storylineApi = null;` next to `mindstageApi`.

Update `destroyAltViews`:

```js
function destroyAltViews() {
  if (mindstageApi) { mindstageApi.destroy(); mindstageApi = null; }
  if (storylineApi) { storylineApi.destroy(); storylineApi = null; }
}
```

Add:

```js
function refreshStorylineIfNeeded() {
  if (viewMode !== 'storyline') return;
  const hostEl = document.getElementById('storyline-host');
  if (!hostEl) return;
  if (!flat.length) return;
  if (!storylineApi) {
    storylineApi = mountStoryline(hostEl, {
      flat,
      selectedId: focusId,
      onNodeClick: (id) => setFocus(id, { fromMap: true })
    });
  } else {
    storylineApi.update({ flat, selectedId: focusId });
  }
}
```

Update `refreshActiveMapView`:

```js
function refreshActiveMapView() {
  if (viewMode === 'mindstage') refreshMindStageIfNeeded();
  if (viewMode === 'storyline') refreshStorylineIfNeeded();
}
```

- [ ] **Step 3: `setViewMode` / tips / focus**

```js
const VIEW_TIPS = {
  mindstage: 'MindStage · 默认三层 · 点折叠钮展开/收起 · 拖动画布 · 滚轮缩放 · 点击节点打开侧栏',
  storyline: '故事线 · 主轴先后 · 侧枝并列 · ①②③ 展开小主轴 · 拖动画布 · 滚轮缩放',
  tree: '左右旋转 · 上下平移（不改视角）· 点击聚焦子树'
};

function setViewMode(mode) {
  const allowed = { tree: 1, mindstage: 1, storyline: 1 };
  const prev = viewMode;
  viewMode = allowed[mode] ? mode : 'mindstage';
  host.dataset.view = viewMode;
  controls.enabled = viewMode === 'tree';
  document.querySelectorAll('.btns button.mode').forEach((btn) => {
    btn.classList.toggle('on', btn.getAttribute('data-mode') === viewMode);
  });
  document.getElementById('tips').textContent = VIEW_TIPS[viewMode] || VIEW_TIPS.tree;

  // tear down inactive alt views to avoid stale listeners
  if (viewMode !== 'mindstage' && mindstageApi) { mindstageApi.destroy(); mindstageApi = null; }
  if (viewMode !== 'storyline' && storylineApi) { storylineApi.destroy(); storylineApi = null; }

  if (viewMode === 'tree') {
    if (focusId && nodeById[focusId]) frameSubtree(focusId);
    else window.resetCam?.(true);
  } else {
    refreshActiveMapView();
  }
}
```

In `setFocus`, after the mindstage block, add:

```js
if (viewMode === 'storyline') {
  if (!opts.fromMap) refreshStorylineIfNeeded();
  else if (storylineApi?.update) storylineApi.update({ selectedId: focusId });
}
```

Wherever course rebuild clears alt views / calls `refreshActiveMapView` or `refreshMindStageIfNeeded` after `flat` rebuild, ensure storyline path is covered via `refreshActiveMapView()` (prefer updating those call sites to `refreshActiveMapView()` if they only call mindstage today).

Mode button listeners: existing code that binds `.btns button.mode` via `data-mode` should pick up the new button automatically — verify; if listeners are id-specific, bind `btn-mode-storyline` the same way as mindstage.

- [ ] **Step 4: Manual verification**

Run prototype server (existing `service.sh` or static server on learning-prototype).  
Open `index.html` → click **故事线**:

1. See main axis for current course (e.g. 中国史 → 史前 → …)
2. Parallel branch visible (e.g. 文化生活)
3. Node with nested sequence shows ①②③ ▸
4. Click ▸ → mini-axis appears below; click ▾ collapses
5. Click a card → right panel title/resources update
6. Switch MindStage / 3D / 故事线 without console errors

- [ ] **Step 5: Commit** — N/A

---

### Task 5: Final verification

**Files:**
- None new

- [ ] **Step 1: Run all layout tests**

Run: `cd .superpowers/brainstorm/learning-prototype && node --test storyline-layout.test.js`  
Expected: PASS

- [ ] **Step 2: Spec checklist**

| Spec requirement | Task |
| --- | --- |
| Auto-layout storyline view | 1–4 |
| Sequence main axis | 1 |
| Parallel side branches | 1–2 |
| Default ①②③, expand mini-axis | 2–3 |
| Recursive expand | 2 |
| maxDepth 8 soft cap | 2 |
| Missing childId skip | 1 |
| Pan/zoom | 3 |
| Select → panel/resources | 4 |
| Mode toggle MindStage \| 故事线 \| 3D | 4 |
| No data model / source changes | (constraint) |

- [ ] **Step 3: Commit** — N/A

---

## Self-Review Notes

1. **Spec coverage:** Interaction, architecture, error handling, tests, non-goals mapped to Tasks 1–5. Free-canvas / source edits explicitly out of plan.
2. **Placeholders:** None intentional; mount visuals described with concrete colors/classes.
3. **Type consistency:** `expandedIds` as `Set` in mount, accepted as Set or array in layout (`new Set(opts.expandedIds || [])`). Expand key = node `id` throughout. `mountStoryline` / `update` / `destroy` naming stable across Tasks 3–4.
