# Storyline Axis Colors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 知识脉络按时间轴分配色系：同轴（含侧枝）同色，新小主轴轮转下一色。

**Architecture:** `storyline-layout.js` 在首次使用某 `axisId` 时按出现顺序分配 `colorIndex`，写入每个 node 与 `axes[]`；`storyline-view.js` 用固定 6 色色板按 index 填色/描边（根节点同色系略深）。不改数据模型。

**Tech Stack:** 原生 ES modules、Node test runner（`node --test`）、SVG 渲染。

## Global Constraints

- Spec: `docs/specs/2026-08-01-storyline-axis-colors-design.md`
- 路径：`family-learning/`
- 侧枝继承锚点轴色；主轴 `colorIndex === 0`；色板长度 6，取模循环
- 不改 MindStage / 3D / courses-data
- 本仓库若无 git，跳过所有 Commit 步骤

## File Structure

| 文件 | 职责 |
| --- | --- |
| `storyline-layout.js` | 轴→colorIndex；node.colorIndex；axes[].colorIndex |
| `storyline-view.js` | AXIS_PALETTE；按 colorIndex 渲染 |
| `storyline-layout.test.js` | colorIndex 规则单测 |

---

### Task 1: Layout 输出 colorIndex（TDD）

**Files:**
- Modify: `family-learning/storyline-layout.js`
- Test: `family-learning/storyline-layout.test.js`

**Interfaces:**
- Consumes: existing `emitNode(..., axisId, ...)`、`axes.push({ id, ... })`、测试用 `flat`
- Produces: each node `{ colorIndex: number }`；each axis `{ colorIndex: number }`；主轴首登为 0

- [ ] **Step 1: Write the failing tests**

Append to `storyline-layout.test.js`:

```js
test('main axis nodes share colorIndex 0; parallel inherits anchor axis', () => {
  const L = layoutStoryline({ flat, width: 900, height: 480, autoExpandDepth: 0 });
  const root = L.nodes.find((n) => n.id === 'p');
  const spine = L.nodes.find((n) => n.id === 'h2g');
  const par = L.nodes.find((n) => n.id === 'culture');
  assert.equal(root.colorIndex, 0);
  assert.equal(spine.colorIndex, 0);
  assert.equal(par.colorIndex, 0);
  const main = L.axes.find((a) => a.id === 'axis:root');
  assert.ok(main);
  assert.equal(main.colorIndex, 0);
});

test('expanded mini-axis gets next colorIndex; its parallel inherits it', () => {
  const L = layoutStoryline({
    flat, width: 900, height: 520, expandedIds: ['h2g']
  });
  const parent = L.nodes.find((n) => n.id === 'h2g');
  const child = L.nodes.find((n) => n.id === 'h3j1');
  const miniPar = L.nodes.find((n) => n.id === 'h3j3');
  assert.equal(parent.colorIndex, 0);
  assert.equal(child.colorIndex, 1);
  assert.equal(miniPar.colorIndex, 0); // h3j3 is parallel on h2g (main axis), not on mini
  const mini = L.axes.find((a) => a.id === 'axis:h2g');
  assert.ok(mini);
  assert.equal(mini.colorIndex, 1);
});
```

Note: `h3j3` is parallel of `h2g` on the main axis → `colorIndex 0`. Mini-axis sequence kids `h3j1`/`h3j2` → `1`.

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
cd .superpowers/brainstorm/learning-prototype && node --test storyline-layout.test.js
```

Expected: FAIL — `colorIndex` undefined / assertion errors.

- [ ] **Step 3: Implement colorIndex assignment in layout**

Near top of `layoutStoryline` (after `nodes`/`axes`/`links` declarations), add:

```js
const PALETTE_LEN = 6;
/** @type {Map<string, number>} */
const axisColorIndex = new Map();
let nextAxisColor = 0;

function colorForAxis(axisId) {
  if (!axisColorIndex.has(axisId)) {
    axisColorIndex.set(axisId, nextAxisColor % PALETTE_LEN);
    nextAxisColor += 1;
  }
  return axisColorIndex.get(axisId);
}
```

In `emitNode`, after setting `axisId`:

```js
colorIndex: colorForAxis(axisId),
```

When pushing any axis object (main + mini), include:

```js
colorIndex: colorForAxis(axisId) // or colorForAxis(mainAxisId)
```

Ensure `colorForAxis(mainAxisId)` runs **before or with** first main-axis `emitNode` so main stays 0. Mini axis id `'axis:' + parentNode.id` first appears in `assignMiniAxis` → gets next index.

- [ ] **Step 4: Run tests to verify they pass**

Run:

```bash
cd .superpowers/brainstorm/learning-prototype && node --test storyline-layout.test.js
```

Expected: all tests PASS (including the two new ones).

- [ ] **Step 5: Commit (skip if not a git repo)**

```bash
git add family-learning/storyline-layout.js \
  family-learning/storyline-layout.test.js
git commit -m "$(cat <<'EOF'
feat(storyline): assign colorIndex per axis in layout

EOF
)"
```

---

### Task 2: View 按 colorIndex 渲染色板

**Files:**
- Modify: `family-learning/storyline-view.js`

**Interfaces:**
- Consumes: `n.colorIndex`、`axis.colorIndex` from layout
- Produces: SVG fill/stroke from `AXIS_PALETTE[index % 6]`

- [ ] **Step 1: Replace role-based fill helpers with palette**

Replace `nodeFill` / `nodeStroke` in `storyline-view.js` with:

```js
const AXIS_PALETTE = [
  { fill: '#2a8f6e', fillRoot: '#1f6f5b', stroke: '#9fd0bd', selectedStroke: '#fff6c8', axis: '#5a8f72' },
  { fill: '#2a7a8f', fillRoot: '#1f5f6f', stroke: '#9ec4d0', selectedStroke: '#fff6c8', axis: '#5a8fa0' },
  { fill: '#8f7a2a', fillRoot: '#6f5f1f', stroke: '#e8d5a0', selectedStroke: '#fff6c8', axis: '#c4a35a' },
  { fill: '#2a5a8f', fillRoot: '#1f4a6f', stroke: '#9ec4ff', selectedStroke: '#fff6c8', axis: '#5a8fc4' },
  { fill: '#6f2a8f', fillRoot: '#5a1f6f', stroke: '#d0a0e8', selectedStroke: '#fff6c8', axis: '#9a5ac4' },
  { fill: '#8f4a2a', fillRoot: '#6f3a1f', stroke: '#e8b090', selectedStroke: '#fff6c8', axis: '#c47a5a' }
];

function paletteFor(index) {
  const i = Number.isFinite(index) ? Math.abs(index) % AXIS_PALETTE.length : 0;
  return AXIS_PALETTE[i];
}

function nodeFill(n) {
  const p = paletteFor(n.colorIndex);
  return n.role === 'root' ? p.fillRoot : p.fill;
}

function nodeStroke(n) {
  const p = paletteFor(n.colorIndex);
  return n.selected ? p.selectedStroke : p.stroke;
}
```

- [ ] **Step 2: Wire drawNode / drawAxis / drawLink**

In `drawNode`:

```js
const stroke = nodeStroke(n);
// ...
fill: nodeFill(n), stroke, ...
```

In `drawAxis(axis)` use `paletteFor(axis.colorIndex).axis` for the three line strokes.

In `drawLink(link, pos)`: resolve color from **target** node’s palette (`pos` lookup → find node in last layout, or stash color on link). Simplest: keep a `byId` map from last `L.nodes` in `paint`:

```js
const byId = Object.fromEntries(L.nodes.map((n) => [n.id, n]));
// drawLink:
const target = byId[link.toId];
const p = paletteFor(target?.colorIndex);
stroke: p.axis, // or slightly dimmer via opacity already set
```

Branch and spine can share target-axis color (侧枝跟锚点同色系 → toId 的 colorIndex 已是锚点轴色).

- [ ] **Step 3: Manual smoke check**

Run local preview (existing `service.sh` / static server). Open 知识脉络，确认：

1. 主轴青绿（色系 0）
2. 展开一节小主轴 → 蓝绿（色系 1）
3. 侧枝与锚点同色
4. 选中描边仍为高亮 `#fff6c8`

- [ ] **Step 4: Re-run layout tests (regression)**

```bash
cd .superpowers/brainstorm/learning-prototype && node --test storyline-layout.test.js
```

Expected: PASS

- [ ] **Step 5: Commit (skip if not a git repo)**

```bash
git add family-learning/storyline-view.js
git commit -m "$(cat <<'EOF'
feat(storyline): render nodes by axis color palette

EOF
)"
```

---

### Task 3: 可选增强 — 第二小轴取模（若课程能展开两条）

**Files:**
- Test: `family-learning/storyline-layout.test.js`
- Modify layout only if test fails (should already work via `nextAxisColor`)

**Interfaces:**
- Consumes: `colorForAxis` from Task 1
- Produces: second distinct mini-axis → `colorIndex === 2`

- [ ] **Step 1: Add test with two expanded spine peers**

If `flat` already has multiple expandable sequence parents, expand two:

```js
test('second mini-axis gets colorIndex 2', () => {
  // Use expandedIds on two parents that each open a mini-axis.
  // If fixture lacks a second expandable, extend flat with a sibling of h2g
  // that has sequence children, then expand both.
  const flat2 = [
    ...flat,
    {
      id: 'h2b', parentId: 'p', title: '汉朝',
      childGroups: [{ relation: 'sequence', childIds: ['hb1', 'hb2'] }],
      childIds: ['hb1', 'hb2']
    },
    { id: 'hb1', parentId: 'h2b', title: '文景', childGroups: [], childIds: [] },
    { id: 'hb2', parentId: 'h2b', title: '武帝', childGroups: [], childIds: [] }
  ];
  // Patch root childGroups to include h2b in sequence after h2g — or rebuild minimal tree.
  const root = flat2.find((n) => n.id === 'p');
  root.childGroups = [
    { relation: 'sequence', childIds: ['prehistory', 'h2g', 'h2b', 'three'] },
    { relation: 'parallel', childIds: ['culture'] }
  ];
  root.childIds = ['prehistory', 'h2g', 'h2b', 'three', 'culture'];

  const L = layoutStoryline({
    flat: flat2, width: 1100, height: 640, expandedIds: ['h2g', 'h2b']
  });
  assert.equal(L.axes.find((a) => a.id === 'axis:h2g').colorIndex, 1);
  assert.equal(L.axes.find((a) => a.id === 'axis:h2b').colorIndex, 2);
});
```

Mutating shared `flat`’s root is OK if this test clones first:

```js
const flat2 = structuredClone(flat);
// then push h2b, hb1, hb2 and patch root
```

- [ ] **Step 2: Run test — expect PASS with Task 1 implementation**

```bash
cd .superpowers/brainstorm/learning-prototype && node --test storyline-layout.test.js
```

If FAIL (axis order differs), fix only assignment order — first `assignMiniAxis` call order defines index.

- [ ] **Step 3: Commit (skip if not a git repo)**

```bash
git add family-learning/storyline-layout.test.js
git commit -m "$(cat <<'EOF'
test(storyline): cover second mini-axis colorIndex

EOF
)"
```

---

## Spec coverage (self-review)

| Spec 要求 | Task |
| --- | --- |
| 按轴换色 / 色板轮转 | Task 1 + 2 |
| 侧枝跟锚点同色 | Task 1（parallel 用 `anchorNode.axisId`） |
| 根与主轴同色系略深 | Task 2 `fillRoot` |
| 选中高亮描边 | Task 2 `selectedStroke` |
| 单测同轴/新轴/侧枝 | Task 1 + 3 |
| 不改 MindStage / 数据模型 | 全局约束 |

Placeholder scan: none.  
Type consistency: `colorIndex` number on nodes and axes throughout.
