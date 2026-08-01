/**
 * Fishbone layout — pixel outer-box measure/assign (MindStage-inspired).
 * Spec: docs/superpowers/specs/2026-08-01-fishbone-pixel-layout-design.md
 *
 * SPINE: sequence → +x (same y); parallel → ±y ribs (same x)
 * RIB:   sequence → further ±y;  parallel → ±x barbs (same y)
 */

const ORDER = '①②③④⑤⑥⑦⑧⑨⑩';
const MAX_DEPTH = 2;
const MIN_W = 56;
const MAX_W = 168;
const BASE_H_GAP = 36;
const BASE_V_GAP = 22;

function orderPrefix(i) {
  return ORDER[i] || `${i + 1}.`;
}

function byIdMap(flat) {
  return Object.fromEntries((flat || []).map((n) => [n.id, n]));
}

function courseRootId(flat) {
  const root = (flat || []).find((n) => !n.parentId);
  return root ? root.id : null;
}

function groupsOf(node) {
  if (!node) return [];
  if (node.childGroups && node.childGroups.length) return node.childGroups;
  if (node.childIds && node.childIds.length) {
    return [{ relation: node.childRelation || 'parallel', childIds: node.childIds }];
  }
  return [];
}

function splitGroups(node) {
  const seq = [];
  const par = [];
  groupsOf(node).forEach((g) => {
    const ids = g.childIds || [];
    if (g.relation === 'sequence') seq.push(...ids);
    else par.push(...ids);
  });
  return { seq, par };
}

function hasAnyChild(node) {
  if (!node) return false;
  if (node.childIds && node.childIds.length) return true;
  return groupsOf(node).some((g) => (g.childIds || []).length);
}

function displayWidth(title) {
  let w = 0;
  const s = title || '';
  for (let i = 0; i < s.length; i++) {
    w += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(s[i]) ? 2 : 1;
  }
  return w;
}

function fontSizeForDepth(depth) {
  if (depth <= 0) return 13;
  if (depth === 1) return 12;
  return 11;
}

/** Pixel size of a node label box (center-based layout uses nw/nh). */
export function measureNodeSize(title, depth = 0) {
  const fontSize = fontSizeForDepth(depth);
  const padX = depth <= 0 ? 28 : 20;
  const padY = 10;
  let textW;
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.font = `${fontSize}px "PingFang SC","Hiragino Sans GB",system-ui,sans-serif`;
        textW = ctx.measureText(title || '').width;
      }
    } catch (_) { /* fall through */ }
  }
  if (textW == null) {
    textW = displayWidth(title) * fontSize * 0.55;
  }
  const nw = Math.min(MAX_W, Math.max(MIN_W, textW + padX));
  const lines = Math.max(1, Math.ceil(textW / (MAX_W - padX)));
  const nh = Math.max(28, lines * fontSize * 1.35 + padY);
  return { nw, nh, fontSize };
}

function gapH(depth) {
  return BASE_H_GAP * Math.max(0.55, 1 - depth * 0.08);
}

function gapV(depth) {
  return BASE_V_GAP * Math.max(0.55, 1 - depth * 0.08);
}

function sumOuter(list, key, gap) {
  if (!list.length) return 0;
  return list.reduce((s, m) => s + m[key], 0) + (list.length - 1) * gap;
}

function maxOuter(list, key) {
  if (!list.length) return 0;
  return Math.max(...list.map((m) => m[key]));
}

/**
 * @param {{
 *   flat: any[],
 *   width?: number,
 *   height?: number,
 *   maxDepth?: number,
 *   expandedIds?: Iterable<string>,
 *   selectedId?: string|null,
 *   rootId?: string,
 * }} opts
 */
export function layoutFishbone(opts) {
  const flat = opts.flat || [];
  const width = Math.max(320, opts.width || 800);
  const height = Math.max(240, opts.height || 400);
  const maxDepth = opts.maxDepth != null ? opts.maxDepth : MAX_DEPTH;
  const expandedIds = new Set(opts.expandedIds || []);
  const selectedId = opts.selectedId || null;
  const byId = byIdMap(flat);
  const rootId = (opts.rootId && byId[opts.rootId]) ? opts.rootId : courseRootId(flat);
  if (!rootId || !byId[rootId]) {
    return { rootId: null, nodes: [], links: [], viewBox: `0 0 ${width} ${height}`, maxDepth };
  }

  /** @type {Map<string, any>} */
  const measured = new Map();

  function canPlaceChildren(parentId, parentDepth) {
    return parentDepth + 1 <= maxDepth || expandedIds.has(parentId);
  }

  function visibleChildren(parentId, parentDepth) {
    if (!canPlaceChildren(parentId, parentDepth)) return { seq: [], par: [] };
    const { seq, par } = splitGroups(byId[parentId]);
    return {
      seq: seq.filter((id) => byId[id]),
      par: par.filter((id) => byId[id])
    };
  }

  function measure(nodeId, mode, depth) {
    const node = byId[nodeId];
    const { nw, nh } = measureNodeSize(node.title, depth);
    const { seq, par } = visibleChildren(nodeId, depth);
    const hG = gapH(depth);
    const vG = gapV(depth);

    if (!seq.length && !par.length) {
      const leaf = {
        nw, nh, outerW: nw, outerH: nh,
        seq: [], par: [], seqM: [], parM: [],
        upM: [], downM: [], leftM: [], rightM: [],
        mode, hG, vG
      };
      measured.set(nodeId + '@' + mode, leaf);
      return leaf;
    }

    if (mode === 'SPINE') {
      const seqM = seq.map((id) => measure(id, 'SPINE', depth + 1));
      const parM = par.map((id) => measure(id, 'RIB', depth + 1));
      const upM = [];
      const downM = [];
      parM.forEach((m, i) => {
        if (i % 2 === 0) upM.push(m);
        else downM.push(m);
      });
      const seqBlockW = sumOuter(seqM, 'outerW', hG);
      const upBlockH = sumOuter(upM, 'outerH', vG);
      const downBlockH = sumOuter(downM, 'outerH', vG);
      const outerW = nw + (seqM.length ? hG + seqBlockW : 0);
      const outerH = nh
        + (upM.length ? vG + upBlockH : 0)
        + (downM.length ? vG + downBlockH : 0);
      const self = {
        nw, nh, outerW, outerH,
        seq, par, seqM, parM, upM, downM,
        leftM: [], rightM: [],
        mode, hG, vG,
        seqBlockW, upBlockH, downBlockH
      };
      measured.set(nodeId + '@' + mode, self);
      return self;
    }

    // RIB
    const seqM = seq.map((id) => measure(id, 'RIB', depth + 1));
    const parM = par.map((id) => measure(id, 'RIB', depth + 1));
    const leftM = [];
    const rightM = [];
    parM.forEach((m, i) => {
      if (i % 2 === 0) leftM.push(m);
      else rightM.push(m);
    });
    const seqBlockH = sumOuter(seqM, 'outerH', vG);
    const leftBlockW = sumOuter(leftM, 'outerW', hG);
    const rightBlockW = sumOuter(rightM, 'outerW', hG);
    const outerH = nh + (seqM.length ? vG + seqBlockH : 0);
    const outerW = nw
      + (leftM.length ? hG + leftBlockW : 0)
      + (rightM.length ? hG + rightBlockW : 0);
    const self = {
      nw, nh, outerW, outerH,
      seq, par, seqM, parM,
      upM: [], downM: [], leftM, rightM,
      mode, hG, vG,
      seqBlockH, leftBlockW, rightBlockW
    };
    measured.set(nodeId + '@' + mode, self);
    return self;
  }

  const rootMeasure = measure(rootId, 'SPINE', 0);

  const nodes = [];
  const links = [];

  function emit(nodeId, x, y, mode, depth, order, role) {
    const node = byId[nodeId];
    const m = measured.get(nodeId + '@' + mode) || measureNodeSize(node.title, depth);
    const n = {
      id: nodeId,
      title: node.title || nodeId,
      role,
      order,
      depth,
      mode,
      x,
      y,
      nw: m.nw,
      nh: m.nh,
      boxW: m.outerW != null ? m.outerW : m.nw,
      boxH: m.outerH != null ? m.outerH : m.nh,
      motion: mode === 'SPINE' ? 'x' : 'y',
      side: y === 0 ? 0 : (y > 0 ? 1 : -1),
      hasMore: false,
      selected: false
    };
    if (hasAnyChild(node)) {
      const vis = visibleChildren(nodeId, depth);
      const all = splitGroups(node);
      const visSet = new Set([...vis.seq, ...vis.par]);
      n.hasMore = [...all.seq, ...all.par].some((id) => !visSet.has(id));
    }
    nodes.push(n);
    return n;
  }

  function assignChildren(nodeId, x, y, mode, depth, signY) {
    const m = measured.get(nodeId + '@' + mode);
    if (!m) return;
    const hG = m.hG;
    const vG = m.vG;

    if (mode === 'SPINE') {
      let cx = x + m.nw / 2 + hG;
      m.seq.forEach((cid, i) => {
        const cm = m.seqM[i];
        const childX = cx + cm.outerW / 2;
        const childY = y;
        emit(cid, childX, childY, 'SPINE', depth + 1, i, 'sequence');
        links.push({ fromId: nodeId, toId: cid, kind: 'spine' });
        assignChildren(cid, childX, childY, 'SPINE', depth + 1, 0);
        cx += cm.outerW + hG;
      });

      // Upper ribs: stack in +y from parent top edge
      let uy = y + m.nh / 2 + vG;
      m.par.forEach((cid, i) => {
        if (i % 2 !== 0) return;
        const cm = m.parM[i];
        const childX = x;
        const childY = uy + cm.outerH / 2;
        emit(cid, childX, childY, 'RIB', depth + 1, null, 'parallel');
        links.push({ fromId: nodeId, toId: cid, kind: 'rib' });
        assignChildren(cid, childX, childY, 'RIB', depth + 1, 1);
        uy += cm.outerH + vG;
      });

      // Lower ribs: stack in -y
      let dy = y - m.nh / 2 - vG;
      m.par.forEach((cid, i) => {
        if (i % 2 === 0) return;
        const cm = m.parM[i];
        const childX = x;
        const childY = dy - cm.outerH / 2;
        emit(cid, childX, childY, 'RIB', depth + 1, null, 'parallel');
        links.push({ fromId: nodeId, toId: cid, kind: 'rib' });
        assignChildren(cid, childX, childY, 'RIB', depth + 1, -1);
        dy -= cm.outerH + vG;
      });
      return;
    }

    const sy = signY || (y >= 0 ? 1 : -1);

    // Sequence further along rib
    let cy = y + sy * (m.nh / 2 + vG);
    m.seq.forEach((cid, i) => {
      const cm = m.seqM[i];
      const childX = x;
      const childY = cy + sy * (cm.outerH / 2);
      emit(cid, childX, childY, 'RIB', depth + 1, i, 'sequence');
      links.push({ fromId: nodeId, toId: cid, kind: 'spine' });
      assignChildren(cid, childX, childY, 'RIB', depth + 1, sy);
      cy += sy * (cm.outerH + vG);
    });

    // Left barbs
    let lx = x - m.nw / 2 - hG;
    m.par.forEach((cid, i) => {
      if (i % 2 !== 0) return;
      const cm = m.parM[i];
      const childX = lx - cm.outerW / 2;
      const childY = y;
      emit(cid, childX, childY, 'RIB', depth + 1, null, 'parallel');
      links.push({ fromId: nodeId, toId: cid, kind: 'rib' });
      assignChildren(cid, childX, childY, 'RIB', depth + 1, sy);
      lx -= cm.outerW + hG;
    });

    // Right barbs
    let rx = x + m.nw / 2 + hG;
    m.par.forEach((cid, i) => {
      if (i % 2 === 0) return;
      const cm = m.parM[i];
      const childX = rx + cm.outerW / 2;
      const childY = y;
      emit(cid, childX, childY, 'RIB', depth + 1, null, 'parallel');
      links.push({ fromId: nodeId, toId: cid, kind: 'rib' });
      assignChildren(cid, childX, childY, 'RIB', depth + 1, sy);
      rx += cm.outerW + hG;
    });
  }

  emit(rootId, 0, 0, 'SPINE', 0, null, 'head');
  assignChildren(rootId, 0, 0, 'SPINE', 0, 0);

  // Local (head at 0,0) → viewport: spine on vertical center, pad left
  const padX = 72;
  const padY = 56;
  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const minX = Math.min(...xs.map((x, i) => x - nodes[i].boxW / 2));
  const maxX = Math.max(...xs.map((x, i) => x + nodes[i].boxW / 2));
  const minY = Math.min(...ys.map((y, i) => y - nodes[i].boxH / 2));
  const maxY = Math.max(...ys.map((y, i) => y + nodes[i].boxH / 2));

  const originX = padX - minX;
  const originY = height / 2; // local y=0 → view center

  nodes.forEach((n) => {
    n.x += originX;
    n.y += originY;
    n.laneY = n.mode === 'SPINE' ? originY : n.y;
    n.anchorX = n.x;
    n.selected = n.id === selectedId;
    // compat aliases
    n.ax = n.x;
    n.ay = n.y;
  });

  const viewMinY = Math.min(...nodes.map((n) => n.y - n.boxH / 2)) - padY;
  const viewMaxY = Math.max(...nodes.map((n) => n.y + n.boxH / 2)) + padY;
  const viewMaxX = Math.max(...nodes.map((n) => n.x + n.boxW / 2)) + padX;
  const vbW = Math.max(width, viewMaxX + padX);
  const vbH = Math.max(height, viewMaxY - viewMinY);
  const y0 = Math.min(0, viewMinY);

  const seqOnMain = nodes.filter((n) => n.mode === 'SPINE');

  return {
    rootId,
    nodes,
    links,
    maxDepth,
    selectedId,
    rootMeasure,
    spine: {
      x1: originX - 28,
      y1: originY,
      x2: seqOnMain.length
        ? Math.max(...seqOnMain.map((n) => n.x + n.nw / 2)) + 40
        : originX + 80,
      y2: originY
    },
    viewBox: `0 ${y0} ${vbW} ${vbH}`,
    bounds: { minX: minX + originX, maxX: maxX + originX, minY: minY + originY, maxY: maxY + originY }
  };
}

function svgEl(tag, attrs, text) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs || {}).forEach(([k, v]) => {
    if (v != null) el.setAttribute(k, String(v));
  });
  if (text != null) el.textContent = text;
  return el;
}

function nodeFill(role, depth) {
  if (role === 'head') return '#1f6f5b';
  if (role === 'sequence') return depth >= 2 ? '#3a9d7a' : '#2a8f6e';
  return depth >= 2 ? '#d4b46a' : '#c4a35a';
}

function nodeRadius(role, depth, nh) {
  if (role === 'head') return Math.max(16, Math.min(22, (nh || 32) * 0.45));
  if (depth >= 2) return 9;
  return 12;
}

/**
 * @param {HTMLElement} hostEl
 * @param {{ flat: any[], selectedId?: string|null, onNodeClick?: (id: string) => void }} opts
 */
export function mountFishbone(hostEl, opts) {
  if (!hostEl) throw new Error('mountFishbone: hostEl required');

  let flat = opts.flat || [];
  let selectedId = opts.selectedId || opts.focusId || null;
  const expandedIds = new Set();
  const onNodeClick = opts.onNodeClick || (() => {});

  hostEl.innerHTML = '';
  hostEl.style.position = hostEl.style.position || 'absolute';
  hostEl.style.inset = hostEl.style.inset || '0';
  hostEl.style.overflow = 'hidden';
  hostEl.style.touchAction = 'none';

  const svg = svgEl('svg', { width: '100%', height: '100%', xmlns: 'http://www.w3.org/2000/svg' });
  svg.style.cssText = 'display:block;width:100%;height:100%;cursor:grab';
  const world = svgEl('g', { class: 'fb-world' });
  svg.appendChild(world);
  hostEl.appendChild(svg);

  let scale = 1;
  let tx = 0;
  let ty = 0;
  let dragging = null;

  function applyTransform() {
    world.setAttribute('transform', `translate(${tx},${ty}) scale(${scale})`);
  }

  function size() {
    return { w: hostEl.clientWidth || 800, h: hostEl.clientHeight || 400 };
  }

  function paint() {
    const { w, h } = size();
    const L = layoutFishbone({ flat, selectedId, expandedIds, width: w, height: h });
    world.innerHTML = '';
    svg.setAttribute('viewBox', L.viewBox);

    if (L.spine) {
      world.appendChild(svgEl('line', {
        x1: L.spine.x1, y1: L.spine.y1, x2: L.spine.x2, y2: L.spine.y2,
        stroke: '#5a8f72', 'stroke-width': 4, 'stroke-linecap': 'round'
      }));
      world.appendChild(svgEl('line', {
        x1: L.spine.x2, y1: L.spine.y2, x2: L.spine.x2 + 18, y2: L.spine.y2 - 12,
        stroke: '#5a8f72', 'stroke-width': 3, 'stroke-linecap': 'round'
      }));
      world.appendChild(svgEl('line', {
        x1: L.spine.x2, y1: L.spine.y2, x2: L.spine.x2 + 18, y2: L.spine.y2 + 12,
        stroke: '#5a8f72', 'stroke-width': 3, 'stroke-linecap': 'round'
      }));
    }

    const pos = Object.fromEntries(L.nodes.map((n) => [n.id, n]));
    L.links.forEach((link) => {
      const a = pos[link.fromId];
      const b = pos[link.toId];
      if (!a || !b) return;
      world.appendChild(svgEl('line', {
        x1: a.x, y1: a.y, x2: b.x, y2: b.y,
        stroke: link.kind === 'rib' ? '#c4a35a' : '#5a8f72',
        'stroke-width': link.kind === 'rib' ? (b.depth >= 2 ? 1.8 : 2.5) : (b.depth >= 2 ? 2.2 : 3.5),
        'stroke-linecap': 'round',
        opacity: 0.9
      }));
    });

    const spineY = L.nodes.find((n) => n.role === 'head')?.y ?? h / 2;

    L.nodes.forEach((n) => {
      const g = svgEl('g', { class: 'fb-node', 'data-node-id': n.id, style: 'cursor:pointer' });
      const r = nodeRadius(n.role, n.depth, n.nh);
      const stroke = n.selected ? '#fff6c8' : (n.role === 'parallel' ? '#e8d5a0' : '#9fd0bd');
      if (n.role === 'head') {
        g.appendChild(svgEl('ellipse', {
          cx: n.x, cy: n.y, rx: Math.max(22, n.nw * 0.28), ry: Math.max(14, n.nh * 0.4),
          fill: nodeFill(n.role, n.depth), stroke, 'stroke-width': n.selected ? 3 : 2
        }));
      } else {
        g.appendChild(svgEl('circle', {
          cx: n.x, cy: n.y, r,
          fill: nodeFill(n.role, n.depth), stroke,
          'stroke-width': n.selected ? 2.6 : 1.4
        }));
      }
      if (n.hasMore) {
        g.appendChild(svgEl('circle', {
          cx: n.x + r * 0.75, cy: n.y - r * 0.75, r: 6,
          fill: '#0f1613', stroke: '#9fd0bd', 'stroke-width': 1
        }));
        g.appendChild(svgEl('text', {
          x: n.x + r * 0.75, y: n.y - r * 0.75 + 3.5,
          fill: '#9fd0bd', 'font-size': 9, 'text-anchor': 'middle',
          'font-family': 'system-ui, sans-serif'
        }, '+'));
      }
      const label = (n.role === 'sequence' && n.order != null)
        ? `${orderPrefix(n.order)} ${n.title}`
        : n.title;
      const outward = n.y < spineY - 0.5 ? -1 : 1;
      const tyLabel = n.mode === 'RIB'
        ? n.y + outward * (n.nh / 2 + 12)
        : n.y + n.nh / 2 + 14;
      const t = svgEl('text', {
        x: n.x, y: tyLabel,
        fill: n.depth >= 2 ? '#b7cfc4' : '#d7e6dd',
        'font-size': n.role === 'head' ? 13 : (n.depth >= 2 ? 10 : 12),
        'text-anchor': 'middle',
        'font-family': 'PingFang SC, Hiragino Sans GB, system-ui, sans-serif'
      }, label);
      t.style.pointerEvents = 'none';
      g.appendChild(t);
      g.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedId = n.id;
        if (n.hasMore) expandedIds.add(n.id);
        onNodeClick(n.id);
        paint();
      });
      world.appendChild(g);
    });

    applyTransform();
  }

  function onWheel(e) {
    e.preventDefault();
    scale = Math.min(2.4, Math.max(0.45, scale * (e.deltaY > 0 ? 0.92 : 1.08)));
    applyTransform();
  }
  function onPointerDown(e) {
    if (e.target.closest && e.target.closest('.fb-node')) return;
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

  svg.addEventListener('wheel', onWheel, { passive: false });
  svg.addEventListener('pointerdown', onPointerDown);
  svg.addEventListener('pointermove', onPointerMove);
  svg.addEventListener('pointerup', onPointerUp);
  svg.addEventListener('pointercancel', onPointerUp);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => paint()) : null;
  if (ro) ro.observe(hostEl);
  paint();

  return {
    update(next) {
      if (next.flat) flat = next.flat;
      if ('selectedId' in next) selectedId = next.selectedId;
      else if ('focusId' in next) selectedId = next.focusId;
      if (next.resetExpanded) expandedIds.clear();
      paint();
    },
    destroy() {
      if (ro) ro.disconnect();
      svg.removeEventListener('wheel', onWheel);
      svg.removeEventListener('pointerdown', onPointerDown);
      svg.removeEventListener('pointermove', onPointerMove);
      svg.removeEventListener('pointerup', onPointerUp);
      svg.removeEventListener('pointercancel', onPointerUp);
      hostEl.innerHTML = '';
    }
  };
}

export { orderPrefix, MAX_DEPTH };
