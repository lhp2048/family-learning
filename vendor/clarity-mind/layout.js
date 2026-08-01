const defaultMeasure = (n) => ({
    width: Math.max(48, n.text.length * 8 + 24),
    height: 32,
});
/** Children that participate in layout (collapsed nodes hide theirs). */
function visibleChildren(n) {
    return n.collapsed ? [] : n.children;
}
/** Build the working tree and measure every node. */
function build(node, measure) {
    return {
        node,
        size: measure(node),
        children: visibleChildren(node).map((c) => build(c, measure)),
        cy: 0,
        extent: 0,
    };
}
/**
 * Pass 1 (vertical): assign each subtree a vertical center relative to a local
 * cursor starting at 0. A leaf reserves its own height; a parent centers on the
 * span of its children. Returns the total height consumed.
 */
function layoutVertical(work, vGap, cursor) {
    if (work.children.length === 0) {
        work.cy = cursor.y + work.size.height / 2;
        work.extent = work.size.height;
        cursor.y += work.size.height + vGap;
        return;
    }
    for (const child of work.children) {
        layoutVertical(child, vGap, cursor);
    }
    const first = work.children[0];
    const last = work.children[work.children.length - 1];
    // Guarantee the parent's own height fits even if its children span less.
    const childSpan = last.cy + last.size.height / 2 - (first.cy - first.size.height / 2);
    work.extent = Math.max(childSpan, work.size.height);
    work.cy = (first.cy + last.cy) / 2;
}
/** Shift a whole subtree vertically by `dy`. */
function shiftVertical(work, dy) {
    work.cy += dy;
    for (const child of work.children)
        shiftVertical(child, dy);
}
/**
 * Pass 2 (horizontal): walk outward from the root assigning x. For the right
 * side, a child sits to the right of its parent; for the left side, to the left.
 * Emits boxes and edges.
 */
function emit(work, parentLeft, parentWidth, depth, side, hGap, out) {
    let x;
    if (side === "left") {
        // Child's right edge sits `hGap` to the left of the parent's left edge.
        x = parentLeft - hGap - work.size.width;
    }
    else if (side === "right") {
        x = parentLeft + parentWidth + hGap;
    }
    else {
        // Root: centered on x = 0.
        x = -work.size.width / 2;
    }
    out.boxes.set(work.node.id, {
        id: work.node.id,
        x,
        y: work.cy - work.size.height / 2,
        width: work.size.width,
        height: work.size.height,
        depth,
        side,
    });
    // Below the root, children always inherit their parent's side.
    for (const child of work.children) {
        out.edges.push({ from: work.node.id, to: child.node.id });
        emit(child, x, work.size.width, depth + 1, side, hGap, out);
    }
}
export function layout(root, options = {}) {
    const measure = options.measure ?? defaultMeasure;
    const hGap = options.hGap ?? 48;
    const vGap = options.vGap ?? 16;
    const twoSided = options.twoSided ?? true;
    const rootWork = build(root, measure);
    const rootSize = rootWork.size;
    // Split first-level children between the two sides.
    const firstLevel = rootWork.children;
    let rightWorks;
    let leftWorks;
    if (twoSided && firstLevel.length > 1) {
        const half = Math.ceil(firstLevel.length / 2);
        rightWorks = firstLevel.slice(0, half);
        leftWorks = firstLevel.slice(half);
    }
    else {
        rightWorks = firstLevel;
        leftWorks = [];
    }
    // Vertical pass, independently per side.
    const measureSide = (works) => {
        const cursor = { y: 0 };
        for (const w of works)
            layoutVertical(w, vGap, cursor);
        return works.length === 0 ? 0 : cursor.y - vGap;
    };
    const rightHeight = measureSide(rightWorks);
    const leftHeight = measureSide(leftWorks);
    const sidesHeight = Math.max(rightHeight, leftHeight);
    const overallHeight = Math.max(sidesHeight, rootSize.height);
    // Center each side vertically within the overall height.
    for (const w of rightWorks)
        shiftVertical(w, (overallHeight - rightHeight) / 2);
    for (const w of leftWorks)
        shiftVertical(w, (overallHeight - leftHeight) / 2);
    rootWork.cy = overallHeight / 2;
    const out = { boxes: new Map(), edges: [] };
    // Emit root box (centered on origin).
    out.boxes.set(root.id, {
        id: root.id,
        x: -rootSize.width / 2,
        y: rootWork.cy - rootSize.height / 2,
        width: rootSize.width,
        height: rootSize.height,
        depth: 0,
        side: "root",
    });
    const rootLeft = -rootSize.width / 2;
    for (const w of rightWorks) {
        out.edges.push({ from: root.id, to: w.node.id });
        emit(w, rootLeft, rootSize.width, 1, "right", hGap, out);
    }
    for (const w of leftWorks) {
        out.edges.push({ from: root.id, to: w.node.id });
        emit(w, rootLeft, rootSize.width, 1, "left", hGap, out);
    }
    // Compute bounds.
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const b of out.boxes.values()) {
        minX = Math.min(minX, b.x);
        minY = Math.min(minY, b.y);
        maxX = Math.max(maxX, b.x + b.width);
        maxY = Math.max(maxY, b.y + b.height);
    }
    return {
        boxes: out.boxes,
        edges: out.edges,
        bounds: { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
    };
}
//# sourceMappingURL=layout.js.map