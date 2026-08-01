/**
 * The layout engine.
 *
 * Turns a {@link MindNode} tree into positioned boxes that a renderer can draw.
 * It is **headless**: it does not measure text itself (that needs a DOM/canvas),
 * so the caller supplies a `measure` function. The result is a flat map of
 * `id -> Box` plus the parent→child edges.
 *
 * Algorithm: a variable-size "tidy tree" laid out on two sides of a central
 * root (the classic mind-map look). First-level children are split between the
 * right and left sides; each side grows outward horizontally and stacks
 * vertically without overlap. Each side is vertically centered against the
 * taller one so the root sits in the middle.
 */
import type { MindNode } from "./model.js";
/** A positioned node. `x`/`y` is the top-left corner. */
export interface Box {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    /** Depth from the root (root = 0). */
    depth: number;
    /** Which side of the root this box sits on. The root itself is `"root"`. */
    side: "left" | "right" | "root";
}
/** A connector from a parent box to a child box. */
export interface Edge {
    from: string;
    to: string;
}
export interface LayoutResult {
    boxes: Map<string, Box>;
    edges: Edge[];
    /** Bounding box of the whole map. */
    bounds: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}
export interface Size {
    width: number;
    height: number;
}
export interface LayoutOptions {
    /** Measure a node's rendered size. Defaults to a rough text estimate. */
    measure?: (node: MindNode) => Size;
    /** Horizontal gap between a parent and its children. Default 48. */
    hGap?: number;
    /** Vertical gap between sibling subtrees. Default 16. */
    vGap?: number;
    /** Lay children out on both sides of the root (true) or only the right. Default true. */
    twoSided?: boolean;
}
export declare function layout(root: MindNode, options?: LayoutOptions): LayoutResult;
