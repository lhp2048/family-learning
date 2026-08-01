/**
 * The clarity data model.
 *
 * A mind map is a single tree of {@link MindNode}s. Every operation in this
 * module is **pure**: it returns a new tree and never mutates its input. That
 * makes undo/redo trivial (keep old references) and rendering predictable.
 */
/** A single topic in the map. */
export interface MindNode {
    /** Stable unique id. */
    id: string;
    /** The topic text. */
    text: string;
    /** Child topics, in display order. */
    children: MindNode[];
    /** When true, children are hidden (and treated as absent by layout). */
    collapsed?: boolean;
    /** Optional longer note attached to the topic. */
    note?: string;
    /** Optional accent color (any CSS color string). Overrides the default
     *  depth-based palette for this node. */
    color?: string;
}
/** A whole map. Thin wrapper so the shape can grow (themes, meta) without churn. */
export interface MindMap {
    root: MindNode;
}
/** Generate a collision-resistant id. Deterministic-enough for a session, unique across maps. */
export declare function createId(): string;
/** Create a node. Pass an explicit `id` (e.g. in tests) or let one be generated. */
export declare function node(text: string, children?: MindNode[], opts?: {
    id?: string;
    collapsed?: boolean;
    note?: string;
    color?: string;
}): MindNode;
/** Create a map from a root node (or root text). */
export declare function createMap(root: MindNode | string): MindMap;
/** Deep clone a subtree. */
export declare function cloneNode(n: MindNode): MindNode;
/** Depth-first find. Returns the node with `id`, or `undefined`. */
export declare function findNode(root: MindNode, id: string): MindNode | undefined;
/** Find the parent of `id`. Returns `undefined` for the root or a missing id. */
export declare function findParent(root: MindNode, id: string): MindNode | undefined;
/** True if `ancestorId` is `id` or an ancestor of `id`. Used to block illegal moves. */
export declare function isAncestor(root: MindNode, ancestorId: string, id: string): boolean;
/** Update a node's fields (text/note/collapsed). Returns a new tree. */
export declare function updateNode(root: MindNode, id: string, patch: Partial<Omit<MindNode, "id" | "children">>): MindNode;
/** Insert `child` under `parentId` at `index` (clamped; defaults to the end). */
export declare function insertChild(root: MindNode, parentId: string, child: MindNode, index?: number): MindNode;
/** Remove the subtree rooted at `id`. Throws if `id` is the root. Returns a new tree. */
export declare function removeNode(root: MindNode, id: string): MindNode;
/** Toggle (or set) the collapsed flag on a node. Returns a new tree. */
export declare function toggleCollapsed(root: MindNode, id: string, value?: boolean): MindNode;
/**
 * Move the subtree `id` under `newParentId` at `index`.
 * Throws if the move would create a cycle (moving a node into its own descendant)
 * or if either node is missing. Returns a new tree.
 */
export declare function moveNode(root: MindNode, id: string, newParentId: string, index?: number): MindNode;
/** Visit every node depth-first (parent before children). */
export declare function walk(root: MindNode, visit: (n: MindNode, depth: number) => void): void;
/** Count all nodes in the tree. */
export declare function countNodes(root: MindNode): number;
