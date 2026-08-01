/**
 * Storyline view — SVG mount, pan/zoom, expand, node click.
 * Spec: docs/specs/2026-08-01-nested-storyline-view-design.md
 */

import { layoutStoryline } from './storyline-layout.js';

const ORDER = '①②③④⑤⑥⑦⑧⑨⑩';

function orderPrefix(i) {
  return ORDER[i - 1] || `${i}.`;
}

function svgEl(tag, attrs, text) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs || {}).forEach(([k, v]) => {
    if (v != null) el.setAttribute(k, String(v));
  });
  if (text != null) el.textContent = text;
  return el;
}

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

/**
 * @param {HTMLElement} hostEl
 * @param {{ flat?: any[], selectedId?: string|null, onNodeClick?: (id: string) => void }} opts
 */
export function mountStoryline(hostEl, opts = {}) {
  if (!hostEl) throw new Error('mountStoryline: hostEl required');

  let flat = opts.flat || [];
  let selectedId = opts.selectedId || null;
  const expandedIds = new Set();
  const collapsedIds = new Set();
  const onNodeClick = opts.onNodeClick || (() => {});

  hostEl.innerHTML = '';
  hostEl.style.position = hostEl.style.position || 'absolute';
  hostEl.style.inset = hostEl.style.inset || '0';
  hostEl.style.overflow = 'hidden';
  hostEl.style.touchAction = 'none';

  const svg = svgEl('svg', { width: '100%', height: '100%', xmlns: 'http://www.w3.org/2000/svg' });
  svg.style.cssText = 'display:block;width:100%;height:100%;cursor:grab';
  const world = svgEl('g', { class: 'sl-world' });
  svg.appendChild(world);
  hostEl.appendChild(svg);

  let scale = 1;
  let tx = 0;
  let ty = 0;
  let dragging = null;
  /** Refit to center when course/flat identity changes; keep pan/zoom across expand. */
  let fitKey = '';
  let hadViewport = false;

  function applyTransform() {
    world.setAttribute('transform', `translate(${tx},${ty}) scale(${scale})`);
  }

  function contentKey() {
    return `${flat.length}:${flat[0]?.id || ''}:${flat[flat.length - 1]?.id || ''}`;
  }

  /** Map pointer (client coords) → SVG user space (viewBox). */
  function clientToSvg(clientX, clientY) {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) {
      const rect = svg.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    }
    const sp = pt.matrixTransform(ctm.inverse());
    return { x: sp.x, y: sp.y };
  }

  /** Center content bbox in the current viewport (scale=1). */
  function fitCenter(L, viewW, viewH) {
    if (!L.nodes.length) {
      scale = 1;
      tx = 0;
      ty = 0;
      return;
    }
    const minX = Math.min(...L.nodes.map((n) => n.x));
    const maxX = Math.max(...L.nodes.map((n) => n.x + n.w));
    const minY = Math.min(...L.nodes.map((n) => n.y));
    const maxY = Math.max(...L.nodes.map((n) => n.y + n.h));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    scale = 1.2;
    tx = viewW / 2 - cx * scale;
    ty = viewH / 2 - cy * scale;
  }

  function drawAxis(axis) {
    const { y, x0, x1 } = axis;
    const axisColor = paletteFor(axis.colorIndex).axis;
    world.appendChild(svgEl('line', {
      x1: x0, y1: y, x2: x1, y2: y,
      stroke: axisColor, 'stroke-width': 3, 'stroke-linecap': 'round'
    }));
    world.appendChild(svgEl('line', {
      x1: x1, y1: y, x2: x1 + 14, y2: y - 8,
      stroke: axisColor, 'stroke-width': 2.5, 'stroke-linecap': 'round'
    }));
    world.appendChild(svgEl('line', {
      x1: x1, y1: y, x2: x1 + 14, y2: y + 8,
      stroke: axisColor, 'stroke-width': 2.5, 'stroke-linecap': 'round'
    }));
  }

  function drawLink(link, byId) {
    const a = byId[link.fromId];
    const b = byId[link.toId];
    if (!a || !b) return;
    const x1 = a.x + a.w;
    const y1 = a.y + a.h / 2;
    const x2 = b.x;
    const y2 = b.y + b.h / 2;
    const p = paletteFor(b.colorIndex);
    const isBranch = link.kind === 'branch';
    // Sequence (spine): solid + thicker. Parallel (branch): lighter dashed + thinner.
    const attrs = {
      x1,
      y1,
      x2,
      y2,
      stroke: isBranch ? p.stroke : p.axis,
      'stroke-width': isBranch ? 1.5 : 2.8,
      'stroke-linecap': 'round',
      opacity: isBranch ? 0.72 : 0.92
    };
    if (isBranch) attrs['stroke-dasharray'] = '5 4';
    world.appendChild(svgEl('line', attrs));
  }

  function drawNode(n) {
    const g = svgEl('g', {
      class: 'sl-node',
      'data-node-id': n.id,
      'data-expanded': n.uiOpen ? '1' : '0',
      style: 'cursor:pointer'
    });
    const stroke = nodeStroke(n);
    const sw = n.selected ? 2.5 : 1.5;
    g.appendChild(svgEl('rect', {
      x: n.x, y: n.y, width: n.w, height: n.h, rx: 8,
      fill: nodeFill(n), stroke, 'stroke-width': sw
    }));

    const label = (n.role === 'sequence' && n.order != null)
      ? `${orderPrefix(n.order)} ${n.title}`
      : n.title;
    const titleY = n.y + n.h / 2 + 5;
    const title = svgEl('text', {
      x: n.x + n.w / 2, y: titleY,
      fill: '#e8f5ef', 'font-size': 14, 'text-anchor': 'middle',
      'font-family': 'PingFang SC, Hiragino Sans GB, system-ui, sans-serif'
    }, label);
    title.style.pointerEvents = 'none';
    g.appendChild(title);

    if (n.expandable) {
      // +/- on the right-middle edge (same placement habit as MindStage).
      const bx = n.x + n.w;
      const by = n.y + n.h / 2;
      const btn = svgEl('g', {
        class: 'sl-expand',
        'data-node-id': n.id,
        style: 'cursor:pointer'
      });
      btn.appendChild(svgEl('circle', {
        class: 'sl-expand',
        'data-node-id': n.id,
        cx: bx, cy: by, r: 11,
        fill: '#1a2e26', stroke: '#7ec9a8', 'stroke-width': 1.6
      }));
      btn.appendChild(svgEl('text', {
        class: 'sl-expand',
        'data-node-id': n.id,
        x: bx, y: by + 5,
        fill: '#cfe8db', 'font-size': 16, 'text-anchor': 'middle',
        'font-family': 'system-ui, sans-serif',
        'font-weight': '600'
      }, n.uiOpen ? '−' : '+'));
      g.appendChild(btn);
    }

    if (n.deepCapped) {
      const badgeX = n.x + n.w - 4;
      const badgeY = n.y + 4;
      g.appendChild(svgEl('rect', {
        x: badgeX - 22, y: badgeY - 9, width: 28, height: 14, rx: 4,
        fill: '#3d2a1a', stroke: '#c4a35a', 'stroke-width': 1
      }));
      const badge = svgEl('text', {
        x: badgeX - 8, y: badgeY + 2,
        fill: '#e8d5a0', 'font-size': 8, 'text-anchor': 'middle',
        'font-family': 'PingFang SC, system-ui, sans-serif'
      }, '过深');
      badge.style.pointerEvents = 'none';
      g.appendChild(badge);
    }

    world.appendChild(g);
  }

  function paint() {
    const w = hostEl.clientWidth || 800;
    const h = hostEl.clientHeight || 400;
    const L = layoutStoryline({
      flat, selectedId, expandedIds, collapsedIds, width: w, height: h
    });
    world.innerHTML = '';
    // Keep user space == CSS pixels so pan/zoom math stays stable.
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

    if (L.error) {
      world.appendChild(svgEl('text', {
        x: w / 2, y: h / 2,
        fill: '#b7cfc4', 'font-size': 14, 'text-anchor': 'middle',
        'font-family': 'system-ui, sans-serif'
      }, L.error));
      applyTransform();
      return;
    }

    L.axes.forEach(drawAxis);
    const byId = Object.fromEntries(L.nodes.map((n) => [n.id, n]));
    L.links.forEach((link) => drawLink(link, byId));
    L.nodes.forEach(drawNode);

    const key = contentKey();
    const ready = w > 40 && h > 40;
    if (ready && (key !== fitKey || !hadViewport)) {
      fitKey = key;
      hadViewport = true;
      fitCenter(L, w, h);
    }
    applyTransform();
  }

  function onWheel(e) {
    e.preventDefault();
    const p = clientToSvg(e.clientX, e.clientY);
    const worldX = (p.x - tx) / scale;
    const worldY = (p.y - ty) / scale;
    const factor = e.deltaY > 0 ? 0.92 : 1.08;
    const newScale = Math.min(2.5, Math.max(0.4, scale * factor));
    // Keep the world point under the cursor fixed.
    tx = p.x - worldX * newScale;
    ty = p.y - worldY * newScale;
    scale = newScale;
    applyTransform();
  }

  function onPointerDown(e) {
    if (e.target.closest?.('[data-node-id]')) return;
    dragging = { x: e.clientX, y: e.clientY, tx, ty };
    svg.style.cursor = 'grabbing';
    svg.setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e) {
    if (!dragging) return;
    tx = dragging.tx + (e.clientX - dragging.x);
    ty = dragging.ty + (e.clientY - dragging.y);
    applyTransform();
  }

  function onPointerUp() {
    dragging = null;
    svg.style.cursor = 'grab';
  }

  function onClick(e) {
    const exp = e.target.closest?.('.sl-expand');
    if (exp) {
      const id = exp.getAttribute('data-node-id');
      if (!id) return;
      const drawn = world.querySelector(`.sl-node[data-node-id="${CSS.escape(id)}"]`);
      const isOpen = drawn?.getAttribute('data-expanded') === '1'
        || (!drawn && expandedIds.has(id));
      if (isOpen) {
        collapsedIds.add(id);
        expandedIds.delete(id);
      } else {
        collapsedIds.delete(id);
        expandedIds.add(id);
      }
      paint();
      return;
    }
    const node = e.target.closest?.('[data-node-id]');
    if (node && !node.classList.contains('sl-expand')) {
      onNodeClick(node.getAttribute('data-node-id'));
    }
  }

  svg.addEventListener('pointerdown', onPointerDown);
  svg.addEventListener('pointermove', onPointerMove);
  svg.addEventListener('pointerup', onPointerUp);
  svg.addEventListener('pointerleave', onPointerUp);
  svg.addEventListener('pointercancel', onPointerUp);
  svg.addEventListener('wheel', onWheel, { passive: false });
  svg.addEventListener('click', onClick);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => paint()) : null;
  if (ro) ro.observe(hostEl);

  paint();

  return {
    update(next = {}) {
      if ('flat' in next) flat = next.flat;
      if ('selectedId' in next) selectedId = next.selectedId;
      paint();
    },
    destroy() {
      if (ro) ro.disconnect();
      svg.removeEventListener('pointerdown', onPointerDown);
      svg.removeEventListener('pointermove', onPointerMove);
      svg.removeEventListener('pointerup', onPointerUp);
      svg.removeEventListener('pointerleave', onPointerUp);
      svg.removeEventListener('pointercancel', onPointerUp);
      svg.removeEventListener('wheel', onWheel);
      svg.removeEventListener('click', onClick);
      hostEl.innerHTML = '';
    }
  };
}
