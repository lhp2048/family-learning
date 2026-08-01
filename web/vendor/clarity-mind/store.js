/**
 * An ergonomic, mutable-feeling wrapper over the pure model + history.
 *
 * The store holds the current {@link MindMap} and an undo stack. Every mutating
 * method applies a pure operation, records the new snapshot, and notifies
 * subscribers. This is what a UI binding (e.g. the React package) drives.
 */
import { History } from "./history.js";
import { createMap, insertChild, moveNode, node, removeNode, toggleCollapsed, updateNode, } from "./model.js";
export class MindMapStore {
    constructor(root, historyLimit = 200) {
        this.listeners = new Set();
        this.history = new History(createMap(root), historyLimit);
    }
    /** The current map (immutable snapshot). */
    get map() {
        return this.history.current;
    }
    /** The root node's id — handy since callers often add to the root. */
    get rootId() {
        return this.map.root.id;
    }
    /** Subscribe to changes. Returns an unsubscribe function. */
    subscribe(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }
    commit(nextRoot) {
        if (nextRoot === this.map.root)
            return;
        this.history.push({ root: nextRoot });
        this.emit();
    }
    emit() {
        for (const l of this.listeners)
            l();
    }
    /** Add a child topic under `parentId`. Returns the new node's id. */
    addChild(parentId, text = "", index) {
        const child = node(text);
        this.commit(insertChild(this.map.root, parentId, child, index));
        return child.id;
    }
    /** Add a sibling after `siblingId`. Throws if `siblingId` is the root. Returns the new id. */
    addSibling(siblingId, text = "") {
        const parent = findParentId(this.map.root, siblingId);
        if (!parent)
            throw new Error("clarity: cannot add a sibling to the root");
        const idx = childIndex(this.map.root, parent, siblingId);
        const child = node(text);
        this.commit(insertChild(this.map.root, parent, child, idx + 1));
        return child.id;
    }
    /** Change a node's text. */
    setText(id, text) {
        this.commit(updateNode(this.map.root, id, { text }));
    }
    /** Change a node's note. */
    setNote(id, note) {
        this.commit(updateNode(this.map.root, id, { note }));
    }
    /** Set a node's accent color; pass `undefined` to clear it back to the default. */
    setColor(id, color) {
        this.commit(updateNode(this.map.root, id, { color }));
    }
    /** Remove a subtree. */
    remove(id) {
        this.commit(removeNode(this.map.root, id));
    }
    /** Toggle (or set) a node's collapsed flag. */
    toggleCollapse(id, value) {
        this.commit(toggleCollapsed(this.map.root, id, value));
    }
    /** Move a subtree under a new parent. */
    move(id, newParentId, index) {
        this.commit(moveNode(this.map.root, id, newParentId, index));
    }
    /** Replace the whole map (e.g. after an import). Resets nothing but the current state. */
    replace(map) {
        this.history.push(map);
        this.emit();
    }
    canUndo() {
        return this.history.canUndo();
    }
    canRedo() {
        return this.history.canRedo();
    }
    undo() {
        if (!this.canUndo())
            return;
        this.history.undo();
        this.emit();
    }
    redo() {
        if (!this.canRedo())
            return;
        this.history.redo();
        this.emit();
    }
}
function findParentId(root, id) {
    for (const child of root.children) {
        if (child.id === id)
            return root.id;
        const hit = findParentId(child, id);
        if (hit)
            return hit;
    }
    return undefined;
}
function childIndex(root, parentId, childId) {
    const find = (n) => {
        if (n.id === parentId)
            return n.children.findIndex((c) => c.id === childId);
        for (const c of n.children) {
            const i = find(c);
            if (i !== -1)
                return i;
        }
        return -1;
    };
    return find(root);
}
/** Convenience factory. */
export function createStore(root) {
    return new MindMapStore(root);
}
//# sourceMappingURL=store.js.map