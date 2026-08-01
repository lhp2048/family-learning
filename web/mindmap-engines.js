/**
 * Clarity / MindStage engines for the prototype.
 * Uses vendored packages under ./vendor (no CDN).
 */

import { toClarityFull, toMindStageOpenLevels } from './layout-adapters.js';
import { loadMindStageSdk } from './vendor/mindstage/load.js';

function svgEl(tag, attrs, text) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs || {}).forEach(([k, v]) => {
    if (v != null) el.setAttribute(k, String(v));
  });
  if (text != null) el.textContent = text;
  return el;
}

function asBoxList(boxes) {
  if (!boxes) return [];
  if (Array.isArray(boxes)) return boxes;
  if (typeof boxes.values === 'function') return Array.from(boxes.values());
  return Object.values(boxes);
}

function asEdgeList(edges) {
  if (!edges) return [];
  if (Array.isArray(edges)) return edges;
  if (typeof edges.values === 'function') return Array.from(edges.values());
  return Object.values(edges);
}

/**
 * @returns {Promise<{ ok: boolean, detail: string, destroy: Function }>}
 */
export async function mountClarityMind(hostEl, root, opts = {}) {
  hostEl.innerHTML = '';
  const onNodeClick = opts.onNodeClick || (() => {});
  try {
    const mod = await import('./vendor/clarity-mind/index.js');
    const layoutFn = mod.layout;
    if (!layoutFn) throw new Error('layout() missing');
    const tree = toClarityFull(root);
    const result = layoutFn(tree, {
      measure: (node) => ({
        width: Math.max(72, ((node.text || '') + '').length * 12 + 28),
        height: 34
      })
    });
    const boxes = asBoxList(result.boxes || result.nodes);
    const edges = asEdgeList(result.edges || result.links);
    if (!boxes.length) throw new Error('no boxes');

    // Attach labels from tree
    const titleById = {};
    (function walk(n) {
      if (!n) return;
      titleById[n.id] = n.text || n.id;
      (n.children || []).forEach(walk);
    })(tree);
    boxes.forEach((b) => {
      if (b.text == null) b.text = titleById[b.id] || b.id;
    });

    const xs = boxes.map((b) => b.x ?? 0);
    const ys = boxes.map((b) => b.y ?? 0);
    const rs = boxes.map((b) => (b.x ?? 0) + (b.width ?? 80));
    const bs = boxes.map((b) => (b.y ?? 0) + (b.height ?? 30));
    const bounds = result.bounds || {};
    const minX = bounds.minX ?? Math.min(...xs);
    const minY = bounds.minY ?? Math.min(...ys);
    const maxX = bounds.maxX ?? Math.max(...rs);
    const maxY = bounds.maxY ?? Math.max(...bs);
    const pad = 40;
    const w = Math.max(320, (bounds.width ?? (maxX - minX)) + pad * 2);
    const h = Math.max(240, (bounds.height ?? (maxY - minY)) + pad * 2);
    const ox = pad - minX;
    const oy = pad - minY;
    const byId = Object.fromEntries(boxes.map((b) => [b.id, b]));

    const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}` });
    svg.style.cssText = 'width:100%;height:100%;display:block';

    const center = (b) => ({
      x: (b.x ?? 0) + ox + (b.width ?? 80) / 2,
      y: (b.y ?? 0) + oy + (b.height ?? 30) / 2
    });

    const drawEdge = (a, b) => {
      const ca = center(a);
      const cb = center(b);
      svg.appendChild(svgEl('line', {
        x1: ca.x, y1: ca.y, x2: cb.x, y2: cb.y,
        stroke: '#5a8f72', 'stroke-width': 2
      }));
    };

    edges.forEach((e) => {
      const a = byId[e.from] || byId[e.source] || byId[e.parentId];
      const b = byId[e.to] || byId[e.target] || byId[e.childId] || byId[e.id];
      if (a && b) drawEdge(a, b);
    });
    if (!edges.length) {
      boxes.forEach((b) => {
        const pid = b.parentId;
        if (pid && byId[pid]) drawEdge(byId[pid], b);
      });
    }

    boxes.forEach((b) => {
      const bw = b.width ?? 80;
      const bh = b.height ?? 30;
      const label = b.text || b.label || b.id;
      const g = svgEl('g', { style: 'cursor:pointer' });
      g.appendChild(svgEl('rect', {
        x: (b.x ?? 0) + ox,
        y: (b.y ?? 0) + oy,
        width: bw,
        height: bh,
        rx: 8,
        fill: '#1f6f5b',
        stroke: '#9fd0bd'
      }));
      const t = svgEl('text', {
        x: (b.x ?? 0) + ox + bw / 2,
        y: (b.y ?? 0) + oy + bh / 2 + 4,
        'text-anchor': 'middle',
        fill: '#e8f5ef',
        'font-size': 12
      }, label);
      t.style.pointerEvents = 'none';
      g.appendChild(t);
      g.addEventListener('click', () => onNodeClick(b.id, label));
      svg.appendChild(g);
    });

    hostEl.appendChild(svg);
    return { ok: true, detail: `clarity ${boxes.length} nodes`, destroy() { hostEl.innerHTML = ''; } };
  } catch (err) {
    hostEl.innerHTML = `<div style="padding:16px;color:#e8a0a0;font-size:13px;line-height:1.5">Clarity 加载失败<br>${err.message || err}</div>`;
    return { ok: false, detail: String(err.message || err), destroy() { hostEl.innerHTML = ''; } };
  }
}

/**
 * Pan / zoom overlay for a MindStage stage element.
 * Drag anywhere to pan; wheel to zoom toward cursor; short press on node = click.
 */
function attachCanvasNav(viewport, stage, opts = {}) {
  const onNodeClick = opts.onNodeClick || (() => {});
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let drag = null; // { x, y, tx, ty, moved, pointerId }

  function apply() {
    stage.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  }

  function contentSize() {
    const svg = stage.querySelector('svg');
    if (!svg) return { w: 400, h: 300 };
    const w = Number(svg.getAttribute('width'))
      || svg.viewBox?.baseVal?.width
      || svg.getBoundingClientRect().width
      || 400;
    const h = Number(svg.getAttribute('height'))
      || svg.viewBox?.baseVal?.height
      || svg.getBoundingClientRect().height
      || 300;
    return { w, h };
  }

  function fit() {
    const { w, h } = contentSize();
    const vw = Math.max(1, viewport.clientWidth);
    const vh = Math.max(1, viewport.clientHeight);
    const pad = 0.9;
    scale = Math.min(vw / w, vh / h, 1.25) * pad;
    scale = Math.max(0.15, Math.min(2.5, scale));
    tx = (vw - w * scale) / 2;
    ty = (vh - h * scale) / 2;
    apply();
  }

  function onWheel(e) {
    e.preventDefault();
    const rect = viewport.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const factor = e.deltaY > 0 ? 0.9 : 1.12;
    const next = Math.max(0.12, Math.min(3.2, scale * factor));
    tx = px - (px - tx) * (next / scale);
    ty = py - (py - ty) * (next / scale);
    scale = next;
    apply();
  }

  function isCollapseControl(target) {
    return !!target?.closest?.('.collapse-btn');
  }

  function onPointerDown(e) {
    if (e.button != null && e.button !== 0) return;
    // Do not capture / drag when hitting +/- : SDK listens for native click on stage.
    if (isCollapseControl(e.target)) {
      drag = null;
      return;
    }
    drag = {
      x: e.clientX,
      y: e.clientY,
      tx,
      ty,
      moved: false,
      pointerId: e.pointerId,
      target: e.target
    };
    viewport.style.cursor = 'grabbing';
    try { viewport.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  }

  function onPointerMove(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && (dx * dx + dy * dy) > 36) drag.moved = true;
    if (!drag.moved) return;
    tx = drag.tx + dx;
    ty = drag.ty + dy;
    apply();
  }

  function onPointerUp(e) {
    if (!drag) return;
    const wasDrag = drag;
    drag = null;
    viewport.style.cursor = 'grab';
    try { viewport.releasePointerCapture(wasDrag.pointerId); } catch (_) { /* ignore */ }

    if (wasDrag.moved) return;
    const t = wasDrag.target;
    if (isCollapseControl(t)) return;
    const g = t?.closest?.('.node-group');
    if (!g) return;
    const id = g.getAttribute('data-id');
    if (!id) return;
    const label = g.querySelector('text')?.textContent || id;
    onNodeClick(id, label);
  }

  viewport.style.cursor = 'grab';
  viewport.style.touchAction = 'none';
  stage.style.transformOrigin = '0 0';
  stage.style.willChange = 'transform';

  viewport.addEventListener('wheel', onWheel, { passive: false });
  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointermove', onPointerMove);
  viewport.addEventListener('pointerup', onPointerUp);
  viewport.addEventListener('pointercancel', onPointerUp);

  // Initial fit only (no double-click reset-to-overview).
  fit();
  requestAnimationFrame(() => fit());

  return {
    fit,
    destroy() {
      viewport.removeEventListener('wheel', onWheel);
      viewport.removeEventListener('pointerdown', onPointerDown);
      viewport.removeEventListener('pointermove', onPointerMove);
      viewport.removeEventListener('pointerup', onPointerUp);
      viewport.removeEventListener('pointercancel', onPointerUp);
    }
  };
}

/**
 * @returns {Promise<{ ok: boolean, detail: string, update?: Function, destroy: Function }>}
 */
export async function mountMindStage(hostEl, root, opts = {}) {
  hostEl.innerHTML = '';
  const onNodeClick = opts.onNodeClick || (() => {});
  const selectedIds = opts.selectedId ? [opts.selectedId] : [];

  const viewport = document.createElement('div');
  viewport.className = 'ms-viewport';
  viewport.style.cssText = 'position:absolute;inset:0;overflow:hidden;';
  const stage = document.createElement('div');
  stage.className = 'ms-stage';
  stage.style.cssText = 'position:absolute;left:0;top:0;';
  viewport.appendChild(stage);
  hostEl.appendChild(viewport);

  try {
    const sdk = await loadMindStageSdk();
    const render = sdk.renderMindMapFromJSON;
    if (!render) throw new Error('renderMindMapFromJSON missing');
    const openLevels = opts.openLevels != null ? opts.openLevels : 3;
    let currentData = toMindStageOpenLevels(root, openLevels);
    const handle = render(stage, currentData, {
      backgroundColor: 'transparent',
      padding: 48,
      collapsible: true,
      selectedNodeIds: selectedIds,
      highlightNodeIds: selectedIds,
      layoutOptions: {
        layoutDirection: 'right',
        spacing: { horizontal: 70, vertical: 28 },
        nodeVisualStyle: 'card'
      }
    });

    const nav = attachCanvasNav(viewport, stage, { onNodeClick });

    // Style SVG for transform-friendly layout (avoid fixed fill blocking pan feel).
    const styleSvg = () => {
      const svg = stage.querySelector('svg');
      if (!svg) return;
      svg.style.display = 'block';
      svg.style.maxWidth = 'none';
      svg.style.background = 'transparent';
      svg.querySelectorAll('.node-group').forEach((g) => {
        g.style.cursor = 'pointer';
      });
      svg.querySelectorAll('.collapse-btn').forEach((el) => {
        el.style.cursor = 'pointer';
        el.style.pointerEvents = 'all';
      });
    };
    styleSvg();

    function toggleCollapsed(nodeId) {
      const walk = (n) => {
        if (!n) return false;
        if (n.id === nodeId) {
          n.meta = n.meta || {};
          n.meta.collapsed = !n.meta.collapsed;
          return true;
        }
        return (n.children || []).some(walk);
      };
      if (!walk(currentData)) return;
      handle?.update?.(currentData);
      styleSvg();
    }

    // Own the +/- click: pan layer used to steal pointer capture and break SDK click.
    const onCollapseClick = (e) => {
      const btn = e.target?.closest?.('.collapse-btn');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      if (id) toggleCollapsed(id);
    };
    stage.addEventListener('click', onCollapseClick, true);

    const mo = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => styleSvg())
      : null;
    if (mo) mo.observe(stage, { childList: true });

    return {
      ok: true,
      detail: 'mindstage ok',
      update(patch = {}) {
        if (patch.selectedId !== undefined) {
          const ids = patch.selectedId ? [patch.selectedId] : [];
          handle?.update?.(undefined, {
            selectedNodeIds: ids,
            highlightNodeIds: ids
          });
          styleSvg();
        }
      },
      destroy() {
        mo?.disconnect();
        stage.removeEventListener('click', onCollapseClick, true);
        nav.destroy();
        try { handle?.unmount?.(); } catch (_) { /* ignore */ }
        hostEl.innerHTML = '';
      }
    };
  } catch (err) {
    hostEl.innerHTML = `<div style="padding:16px;color:#e8a0a0;font-size:13px;line-height:1.5">MindStage 加载失败<br>${err.message || err}</div>`;
    return { ok: false, detail: String(err.message || err), destroy() { hostEl.innerHTML = ''; } };
  }
}
