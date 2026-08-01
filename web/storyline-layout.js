/**
 * Storyline layout — measure (bottom-up) → assign (top-down).
 * Expanding a node grows its outer box; ancestors/siblings reflow so
 * nested mini-axes never open "in place" on top of reserved space.
 *
 * Spec: docs/specs/2026-08-01-nested-storyline-view-design.md
 */

const GAP_X = 36;
const CARD_H = 52;
const BRANCH_GAP_Y = 24;
const AXIS_BAND_GAP = 40; // room for +/- expand control under the card
/** Extra gap after the parent card's right edge before the mini-axis starts. */
const MINI_AXIS_GAP_AFTER_PARENT = 24;
const DEFAULT_MAX_DEPTH = 8;
/**
 * Default open levels for 知识脉络 (not MindStage's 3).
 * 1 = main-axis first layer only (e.g. 中国古代史 → 史前/夏商周/秦汉); deeper needs +.
 * autoExpandDepth = openLevels - 1.
 */
const DEFAULT_OPEN_LEVELS = 1;
const DEFAULT_AUTO_EXPAND_DEPTH = DEFAULT_OPEN_LEVELS - 1;
const PAD = 40;

function cardWidth(title) {
  return Math.max(88, Math.min(168, 20 + (title || '').length * 15));
}

function byIdMap(flat) {
  return Object.fromEntries((flat || []).map((n) => [n.id, n]));
}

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

function hasSequenceChildren(node, byId) {
  return groupsOf(node).some(
    (g) => g.relation === 'sequence' && g.childIds.some((id) => byId[id])
  );
}

/** +/- when the node has any resolvable children to reveal. */
function isExpandable(node, byId) {
  return groupsOf(node).some((g) => g.childIds.some((id) => byId[id]));
}

function sumOuter(list, key, gap) {
  if (!list.length) return 0;
  return list.reduce((s, m) => s + m[key], 0) + (list.length - 1) * gap;
}

function maxOuter(list, key) {
  if (!list.length) return 0;
  return Math.max(...list.map((m) => m[key]));
}

function emptyLayout(width, height, error) {
  return {
    rootId: null,
    nodes: [],
    axes: [],
    links: [],
    viewBox: `0 0 ${width} ${height}`,
    error
  };
}

function splitChildIds(raw, byId) {
  const seq = [];
  const par = [];
  for (const g of groupsOf(raw)) {
    for (const id of g.childIds) {
      if (!byId[id]) {
        console.warn(`storyline-layout: missing childId "${id}"`);
        continue;
      }
      if (g.relation === 'sequence') seq.push(id);
      else par.push(id);
    }
  }
  return { seq, par };
}

/**
 * @param {{
 *   flat: any[],
 *   selectedId?: string|null,
 *   expandedIds?: Iterable<string>,
 *   collapsedIds?: Iterable<string>,
 *   autoExpandDepth?: number,
 *   width?: number,
 *   height?: number,
 *   maxDepth?: number,
 * }} opts
 */
export function layoutStoryline(opts) {
  const flat = opts.flat || [];
  const width = Math.max(320, opts.width || 800);
  const height = Math.max(240, opts.height || 480);
  const maxDepth = opts.maxDepth != null ? opts.maxDepth : DEFAULT_MAX_DEPTH;
  const autoExpandDepth = opts.autoExpandDepth != null
    ? opts.autoExpandDepth
    : DEFAULT_AUTO_EXPAND_DEPTH;
  const expandedIds = new Set(opts.expandedIds || []);
  const collapsedIds = new Set(opts.collapsedIds || []);
  const selectedId = opts.selectedId || null;
  const byId = byIdMap(flat);

  function nodeExpanded(nodeId, depth) {
    if (collapsedIds.has(nodeId)) return false;
    if (expandedIds.has(nodeId)) return true;
    return depth < autoExpandDepth;
  }

  const root = (flat || []).find((n) => n.parentId == null);
  if (!root) {
    return emptyLayout(width, height, 'no root');
  }

  /** @type {Map<string, any>} */
  const measured = new Map();

  /** Pure card, no children (leaf slot under a shallow parent). */
  function measureLeaf(nodeId, depth) {
    const raw = byId[nodeId];
    const nw = cardWidth(raw.title);
    const nh = CARD_H;
    return {
      id: nodeId,
      nw,
      nh,
      aboveH: 0,
      belowH: 0,
      outerW: nw,
      outerH: nh,
      expandable: isExpandable(raw, byId),
      expanded: false,
      uiOpen: false,
      deepCapped: false,
      up: [],
      down: [],
      miniSeq: [],
      miniBandH: 0,
      miniBlockW: 0,
      depth
    };
  }

  /**
   * Visible but sequence-collapsed: card + one layer of direct parallel children.
   * Sequence kids still require expand (mini-axis). Explicitly expanded parallel
   * kids use full measure so their descendants can appear.
   */
  function measureShallow(nodeId, depth) {
    if (collapsedIds.has(nodeId)) return measureLeaf(nodeId, depth);

    const cacheKey = 's:' + nodeId + '@' + depth;
    if (measured.has(cacheKey)) return measured.get(cacheKey);

    const raw = byId[nodeId];
    const nw = cardWidth(raw.title);
    const nh = CARD_H;
    const { par } = splitChildIds(raw, byId);
    const expandable = isExpandable(raw, byId);

    const parEntries = [];
    if (depth < maxDepth) {
      for (const id of par) {
        const open = !collapsedIds.has(id) && expandedIds.has(id);
        parEntries.push({
          id,
          m: open ? measure(id, depth) : measureLeaf(id, depth)
        });
      }
    }
    const up = [];
    const down = [];
    parEntries.forEach((p, i) => {
      if (i % 2 === 0) up.push(p);
      else down.push(p);
    });
    const aboveH = up.length
      ? sumOuter(up.map((p) => p.m), 'outerH', BRANCH_GAP_Y) + BRANCH_GAP_Y
      : 0;
    const belowH = down.length
      ? sumOuter(down.map((p) => p.m), 'outerH', BRANCH_GAP_Y) + BRANCH_GAP_Y
      : 0;
    const parRight = parEntries.length
      ? GAP_X + maxOuter(parEntries.map((p) => p.m), 'outerW')
      : 0;

    const self = {
      id: nodeId,
      nw,
      nh,
      aboveH,
      belowH,
      outerW: Math.max(nw + parRight, nw),
      outerH: aboveH + nh + belowH,
      expandable,
      expanded: false,
      uiOpen: parEntries.length > 0,
      deepCapped: false,
      up,
      down,
      miniSeq: [],
      miniBandH: 0,
      miniBlockW: 0,
      depth
    };
    measured.set(cacheKey, self);
    return self;
  }

  /**
   * @param {string} nodeId
   * @param {number} depth
   * @param {{ allowAuto?: boolean, closedAs?: 'shallow'|'leaf' }} [opt]
   *   allowAuto: sequence kids may use autoExpandDepth.
   *   closedAs: when not open — 'shallow' keeps one parallel fan; 'leaf' is card-only
   *   (use 'leaf' for parallel siblings under an expanded parent so + opens exactly one layer).
   */
  function measureChild(nodeId, depth, opt = {}) {
    const allowAuto = opt.allowAuto !== false;
    const closedAs = opt.closedAs === 'leaf' ? 'leaf' : 'shallow';
    const open = collapsedIds.has(nodeId)
      ? false
      : expandedIds.has(nodeId)
        ? true
        : (allowAuto && depth < autoExpandDepth);
    if (open) return measure(nodeId, depth);
    return closedAs === 'leaf' ? measureLeaf(nodeId, depth) : measureShallow(nodeId, depth);
  }

  /**
   * Bottom-up: outerW/outerH include card + one layer of children.
   * Deeper layers need expand (or autoExpandDepth for the first sequence layer).
   */
  function measure(nodeId, depth) {
    const cacheKey = nodeId + '@' + depth;
    if (measured.has(cacheKey)) return measured.get(cacheKey);

    const raw = byId[nodeId];
    const nw = cardWidth(raw.title);
    const nh = CARD_H;
    const collapsed = collapsedIds.has(nodeId);
    const expanded = !collapsed && nodeExpanded(nodeId, depth);
    const expandable = isExpandable(raw, byId);
    const { seq, par } = splitChildIds(raw, byId);
    const sequenceCapped = depth + 1 >= maxDepth;
    const deepCapped = hasSequenceChildren(raw, byId) && expanded && seq.length > 0 && sequenceCapped;

    /** @type {Array<{ id: string, m: any }>} */
    const parEntries = [];
    if (!collapsed && depth < maxDepth) {
      for (const id of par) {
        // Parallel kids: card-only unless that kid is itself expanded (avoid +2 layers).
        parEntries.push({
          id,
          m: measureChild(id, depth, { allowAuto: false, closedAs: 'leaf' })
        });
      }
    }

    const up = [];
    const down = [];
    parEntries.forEach((p, i) => {
      if (i % 2 === 0) up.push(p);
      else down.push(p);
    });

    // Stack parallel lanes: each lane reserves the child's outerH (shallow unless expanded).
    const aboveH = up.length
      ? sumOuter(up.map((p) => p.m), 'outerH', BRANCH_GAP_Y) + BRANCH_GAP_Y
      : 0;
    let belowParH = down.length
      ? sumOuter(down.map((p) => p.m), 'outerH', BRANCH_GAP_Y) + BRANCH_GAP_Y
      : 0;

    /** @type {Array<{ id: string, m: any }>} */
    let miniSeq = [];
    let miniBandH = 0;
    let miniBlockW = 0;
    if (expanded && seq.length && !sequenceCapped) {
      // One layer of sequence cards; child opens further only if expanded / auto depth.
      miniSeq = seq.map((id) => ({ id, m: measureChild(id, depth + 1, { allowAuto: true }) }));
      // Mini-axis starts past the parent card (nw + gap), then children.
      miniBlockW = nw + MINI_AXIS_GAP_AFTER_PARENT
        + sumOuter(miniSeq.map((s) => s.m), 'outerW', GAP_X);
      const maxAbove = maxOuter(miniSeq.map((s) => s.m), 'aboveH');
      const maxBelow = maxOuter(miniSeq.map((s) => s.m), 'belowH');
      // gap from parent card → child-above → cards → child-below
      miniBandH = AXIS_BAND_GAP + maxAbove + nh + maxBelow;
    }

    // Mini-axis sits first below the card; down-parallels continue under that band.
    const belowH = miniBandH + belowParH;

    const parRight = parEntries.length
      ? GAP_X + maxOuter(parEntries.map((p) => p.m), 'outerW')
      : 0;
    const outerW = Math.max(nw + parRight, miniBlockW > 0 ? miniBlockW : nw, nw);
    const outerH = aboveH + nh + belowH;

    const self = {
      id: nodeId,
      nw,
      nh,
      aboveH,
      belowH,
      outerW,
      outerH,
      expandable,
      expanded,
      uiOpen: parEntries.length > 0 || miniSeq.length > 0,
      deepCapped,
      up,
      down,
      miniSeq,
      miniBandH,
      miniBlockW,
      depth
    };
    measured.set(cacheKey, self);
    return self;
  }

  /** @type {Array<any>} */
  const nodes = [];
  /** @type {Array<{ id: string, y: number, x0: number, x1: number, depth: number }>} */
  const axes = [];
  /** @type {Array<{ fromId: string, toId: string, kind: 'spine'|'branch' }>} */
  const links = [];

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

  function emitNode(raw, role, order, depth, axisId, x, y, meta) {
    const n = {
      id: raw.id,
      title: raw.title,
      x,
      y,
      w: meta.nw,
      h: meta.nh,
      role,
      order,
      depth,
      axisId,
      colorIndex: colorForAxis(axisId),
      expandable: meta.expandable,
      expanded: meta.expanded,
      uiOpen: !!meta.uiOpen,
      deepCapped: !!meta.deepCapped,
      selected: raw.id === selectedId
    };
    nodes.push(n);
    return n;
  }

  /**
   * Place parallel lanes above/below anchor card. Each lane uses the child's outer box.
   */
  function assignParallels(anchorNode, meta) {
    let cursorUp = anchorNode.y - BRANCH_GAP_Y;
    for (const p of meta.up) {
      const childTop = cursorUp - p.m.outerH;
      // Card sits below its own aboveH inside the outer box.
      const cardX = anchorNode.x + anchorNode.w + GAP_X;
      const cardY = childTop + p.m.aboveH;
      const childRaw = byId[p.id];
      const childNode = emitNode(
        childRaw, 'parallel', null, anchorNode.depth, anchorNode.axisId, cardX, cardY, p.m
      );
      links.push({ fromId: anchorNode.id, toId: p.id, kind: 'branch' });
      // Place whatever this child's meta already measured (one parallel layer / expands).
      assignChildren(childNode, p.m);
      cursorUp = childTop - BRANCH_GAP_Y;
    }

    let cursorDown = anchorNode.y + anchorNode.h + meta.miniBandH + BRANCH_GAP_Y;
    for (const p of meta.down) {
      const childTop = cursorDown;
      const cardX = anchorNode.x + anchorNode.w + GAP_X;
      const cardY = childTop + p.m.aboveH;
      const childRaw = byId[p.id];
      const childNode = emitNode(
        childRaw, 'parallel', null, anchorNode.depth, anchorNode.axisId, cardX, cardY, p.m
      );
      links.push({ fromId: anchorNode.id, toId: p.id, kind: 'branch' });
      assignChildren(childNode, p.m);
      cursorDown = childTop + p.m.outerH + BRANCH_GAP_Y;
    }
  }

  function assignMiniAxis(parentNode, meta) {
    if (!meta.miniSeq.length) return;
    const childDepth = parentNode.depth + 1;
    const axisId = 'axis:' + parentNode.id;
    const maxAbove = maxOuter(meta.miniSeq.map((s) => s.m), 'aboveH');
    const axisCardY = parentNode.y + parentNode.h + AXIS_BAND_GAP + maxAbove;

    // Start past the parent's right edge so the spine clearly continues forward.
    let x = parentNode.x + parentNode.w + MINI_AXIS_GAP_AFTER_PARENT;
    let lastId = parentNode.id;
    let order = 1;
    /** @type {Array<any>} */
    const placed = [];

    for (const s of meta.miniSeq) {
      const raw = byId[s.id];
      const cardY = axisCardY;
      const n = emitNode(raw, 'sequence', order, childDepth, axisId, x, cardY, s.m);
      links.push({ fromId: lastId, toId: s.id, kind: 'spine' });
      lastId = s.id;
      placed.push({ node: n, m: s.m });
      // Advance by full outer width so nested expands push later siblings.
      x += s.m.outerW + GAP_X;
      order += 1;
    }

    if (placed.length) {
      axes.push({
        id: axisId,
        y: axisCardY + CARD_H / 2,
        x0: placed[0].node.x,
        x1: placed[placed.length - 1].node.x + placed[placed.length - 1].node.w,
        depth: childDepth,
        colorIndex: colorForAxis(axisId)
      });
      for (const p of placed) {
        // Attach parallel fans (and nested expands) for every visible mini-axis child.
        assignChildren(p.node, p.m);
      }
    }
  }

  function assignChildren(parentNode, meta) {
    if (parentNode.depth >= maxDepth) return;
    // Sequence mini-axis only when expanded; parallel side-branches always (one layer in meta).
    if (meta.expanded) assignMiniAxis(parentNode, meta);
    assignParallels(parentNode, meta);
  }

  // --- Measure whole tree, then assign from root ---
  const rootM = measure(root.id, 0);

  // Root-level walk: root card + its sequence siblings on main axis + root parallels.
  // Sequence children of root are NOT inside root's mini-axis; they share the main spine
  // (same as previous behavior). Re-measure root's sequence children as spine peers.
  const rootGroups = groupsOf(root);
  const rootSeq = [];
  const rootPar = [];
  for (const g of rootGroups) {
    for (const id of g.childIds) {
      if (!byId[id]) {
        console.warn(`storyline-layout: missing childId "${id}"`);
        continue;
      }
      if (g.relation === 'sequence') rootSeq.push(id);
      else rootPar.push(id);
    }
  }

  // Main-axis peers: full measure only if expanded; otherwise card + one parallel layer.
  // Collapsing the root hides its spine/parallel fan (same as other nodes' −).
  const rootCollapsed = collapsedIds.has(root.id);
  const spineEntries = rootCollapsed
    ? []
    : rootSeq.map((id) => ({ id, m: measure(id, 0) }));
  // Root parallels: one layer unless that parallel node is expanded.
  const rootParEntries = rootCollapsed
    ? []
    : rootPar.map((id) => ({ id, m: measureChild(id, 0) }));
  const rootUp = [];
  const rootDown = [];
  rootParEntries.forEach((p, i) => {
    if (i % 2 === 0) rootUp.push(p);
    else rootDown.push(p);
  });
  const rootAboveH = rootUp.length
    ? sumOuter(rootUp.map((p) => p.m), 'outerH', BRANCH_GAP_Y) + BRANCH_GAP_Y
    : 0;
  const rootBelowParH = rootDown.length
    ? sumOuter(rootDown.map((p) => p.m), 'outerH', BRANCH_GAP_Y) + BRANCH_GAP_Y
    : 0;
  // Spine peers may need below/above space; main axis y must clear the tallest aboveH.
  const spineMaxAbove = Math.max(rootAboveH, maxOuter(spineEntries.map((s) => s.m), 'aboveH'));
  const spineMaxBelow = Math.max(rootBelowParH, maxOuter(spineEntries.map((s) => s.m), 'belowH'));

  const mainAxisId = 'axis:root';
  const mainCardY = PAD + spineMaxAbove;
  let x = PAD;
  let lastSpineId = root.id;

  const rootMeta = {
    nw: rootM.nw,
    nh: rootM.nh,
    expandable: rootM.expandable,
    // Root's nested sequence is shown as main-axis peers, not mini-axis under root.
    expanded: false,
    uiOpen: spineEntries.length > 0 || rootParEntries.length > 0,
    deepCapped: false,
    aboveH: rootAboveH,
    belowH: rootBelowParH,
    miniSeq: [],
    miniBandH: 0,
    up: rootUp,
    down: rootDown,
    outerW: rootM.nw,
    outerH: rootAboveH + rootM.nh + rootBelowParH
  };

  const rootNode = emitNode(root, 'root', null, 0, mainAxisId, x, mainCardY, rootMeta);
  x += Math.max(rootMeta.nw, rootMeta.outerW) + GAP_X;
  // Place root-level parallels relative to root card
  assignParallels(rootNode, rootMeta);

  let order = 1;
  for (const s of spineEntries) {
    const raw = byId[s.id];
    const n = emitNode(raw, 'sequence', order, 0, mainAxisId, x, mainCardY, s.m);
    links.push({ fromId: lastSpineId, toId: s.id, kind: 'spine' });
    lastSpineId = s.id;
    assignChildren(n, s.m);
    x += s.m.outerW + GAP_X;
    order += 1;
  }

  axes.push({
    id: mainAxisId,
    y: mainCardY + CARD_H / 2,
    x0: rootNode.x,
    x1: nodes.filter((n) => n.axisId === mainAxisId && n.role !== 'parallel').reduce(
      (max, n) => Math.max(max, n.x + n.w),
      rootNode.x + rootNode.w
    ),
    depth: 0,
    colorIndex: colorForAxis(mainAxisId)
  });

  if (!nodes.length) {
    return emptyLayout(width, height, null);
  }

  const allMinX = Math.min(...nodes.map((n) => n.x));
  const allMaxX = Math.max(...nodes.map((n) => n.x + n.w));
  const allMinY = Math.min(...nodes.map((n) => n.y));
  const allMaxY = Math.max(...nodes.map((n) => n.y + n.h));
  // Include reserved outer bands (above first / below last) for viewBox comfort
  const contentMinY = Math.min(allMinY, mainCardY - spineMaxAbove);
  const contentMaxY = Math.max(allMaxY, mainCardY + CARD_H + spineMaxBelow);
  const vbPad = 24;
  const shiftX = allMinX < vbPad ? vbPad - allMinX : 0;
  const shiftY = contentMinY < vbPad ? vbPad - contentMinY : 0;
  if (shiftX || shiftY) {
    for (const n of nodes) {
      n.x += shiftX;
      n.y += shiftY;
    }
    for (const ax of axes) {
      ax.x0 += shiftX;
      ax.x1 += shiftX;
      ax.y += shiftY;
    }
  }
  const vbW = Math.max(width, allMaxX - allMinX + 2 * vbPad + shiftX);
  const vbH = Math.max(height, contentMaxY - contentMinY + 2 * vbPad + shiftY);

  return {
    rootId: root.id,
    nodes,
    axes,
    links,
    viewBox: `0 0 ${vbW} ${vbH}`,
    error: null
  };
}
