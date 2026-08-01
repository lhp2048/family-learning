/**
 * Adapt course knowledge trees to third-party mind-map libraries.
 */

/** Flatten course root → { id, title, children, childGroups } tree (live nodes). */
export function courseRootOf(course) {
  return course?.trees?.[0]?.root || null;
}

/** clarity-mind / generic: { id, text, children, collapsed? } */
export function toClarityTree(node, depth = 0, maxDepth = 2) {
  if (!node) return null;
  const kids = node.children || [];
  const collapsed = depth >= maxDepth && kids.length > 0;
  return {
    id: node.id,
    text: node.title || node.id,
    collapsed: collapsed || undefined,
    children: collapsed ? [] : kids.map((c) => toClarityTree(c, depth + 1, maxDepth)).filter(Boolean)
  };
}

/** mindstage-sdk: { content, children, id? } */
export function toMindStageTree(node, depth = 0, maxDepth = 2) {
  if (!node) return null;
  const kids = node.children || [];
  const hideKids = depth >= maxDepth && kids.length > 0;
  return {
    id: node.id,
    content: node.title || node.id,
    children: hideKids ? [] : kids.map((c) => toMindStageTree(c, depth + 1, maxDepth)).filter(Boolean)
  };
}

/** Full tree (no depth clip) for libraries that collapse themselves. */
export function toMindStageFull(node) {
  if (!node) return null;
  return {
    id: node.id,
    content: node.title || node.id,
    children: (node.children || []).map(toMindStageFull)
  };
}

/**
 * Full tree with deeper nodes pre-collapsed so only `openLevels` are expanded.
 * openLevels=3 → depths 0..2 visible; nodes at depth>=2 with children start collapsed.
 */
export function toMindStageOpenLevels(node, openLevels = 3, depth = 0) {
  if (!node) return null;
  const kids = node.children || [];
  const maxOpenDepth = Math.max(0, openLevels - 1); // 3 levels → collapse from depth 2
  const collapsed = depth >= maxOpenDepth && kids.length > 0;
  return {
    id: node.id,
    content: node.title || node.id,
    meta: { collapsed: !!collapsed },
    children: kids.map((c) => toMindStageOpenLevels(c, openLevels, depth + 1))
  };
}

export function toClarityFull(node) {
  if (!node) return null;
  // clarity-mind layout requires `children` always present (even []).
  return {
    id: node.id,
    text: node.title || node.id,
    children: (node.children || []).map(toClarityFull)
  };
}
