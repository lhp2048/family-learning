# Fishbone Pixel Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace fishbone grid packing with MindStage-style pixel measure + centered outer-box assign, keeping spine/rib semantics.

**Architecture:** Keep `layoutFishbone` / `mountFishbone` in `fishbone-view.js`. Add `measureNodeSize` (canvas or fallback). Rewrite measure/assign to use pixel `nw/nh/outerW/outerH` and center-aligned sibling blocks. Update tests to assert pixel geometry.

**Tech Stack:** Vanilla JS modules, Node test runner (`node --test`), no new deps.

## Global Constraints

- Preserve SPINE/RIB + sequence/parallel + `childGroups` + `expandedIds` + course-root head
- No force-directed layout
- Spec: `docs/specs/2026-08-01-fishbone-pixel-layout-design.md`
- Workspace may not be a git repo — skip commits if `git` unavailable

## File Map

| File | Role |
| --- | --- |
| `fishbone-view.js` | `measureNodeSize`, pixel `layoutFishbone`, mount unchanged API |
| `fishbone-view.test.js` | Geometry assertions in pixels |
| `2026-08-01-fishbone-layout-algorithm.md` | Already points to pixel spec |

---

### Task 1: Failing tests for pixel layout

**Files:**
- Modify: `family-learning/fishbone-view.test.js`

**Interfaces:**
- Consumes: `layoutFishbone({ flat, width, height, maxDepth, expandedIds })`
- Produces: tests expecting `nw`, shared pixel `y` on spine sequence, non-overlapping AABB

- [x] **Step 1: Rewrite geometry tests** for pixels (`x`/`y`/`nw`/`nh`/`boxW`/`boxH`); drop `ax`/`ay` uniqueness if unused
- [x] **Step 2: Add** long-title `nw` > short-title; spine siblings non-overlap AABB; ribs opposite signs of `y`
- [x] **Step 3: Run** `node --test fishbone-view.test.js` — expect FAIL on new assertions / old `ax` fields

### Task 2: Pixel measure + assign

**Files:**
- Modify: `family-learning/fishbone-view.js`

**Interfaces:**
- Produces: `layoutFishbone` nodes with `{ id, x, y, nw, nh, boxW, boxH, mode, depth, ... }` centers in pixels before viewport shift; after shift still centers in view space

- [x] **Step 1: Add** `measureNodeSize(title, depth)` + gap helpers
- [x] **Step 2: Rewrite** `measure` / `assignChildren` per pixel spec (outer boxes, center ribs)
- [x] **Step 3: Map** layout → viewport (center spine, pad); remove primary overlap-scale hack
- [x] **Step 4: Run tests** — all PASS
- [x] **Step 5: Manual** open index → 鱼骨 → expand 秦的统一；对照疏密

### Task 3: Mount polish

**Files:**
- Modify: `fishbone-view.js` (`mountFishbone` label offset if needed)
- Modify: `index.html` tip line if copy should mention pixel packing (optional)

- [x] **Step 1: Ensure** labels/radius use `nw/nh` reasonably
- [x] **Step 2: Re-run tests** + hard-refresh fishbone view
