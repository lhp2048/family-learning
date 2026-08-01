import { type MindMap, type MindNode } from "./model.js";
export type Unsubscribe = () => void;
export declare class MindMapStore {
    private history;
    private listeners;
    constructor(root: MindNode | string, historyLimit?: number);
    /** The current map (immutable snapshot). */
    get map(): MindMap;
    /** The root node's id — handy since callers often add to the root. */
    get rootId(): string;
    /** Subscribe to changes. Returns an unsubscribe function. */
    subscribe(listener: () => void): Unsubscribe;
    private commit;
    private emit;
    /** Add a child topic under `parentId`. Returns the new node's id. */
    addChild(parentId: string, text?: string, index?: number): string;
    /** Add a sibling after `siblingId`. Throws if `siblingId` is the root. Returns the new id. */
    addSibling(siblingId: string, text?: string): string;
    /** Change a node's text. */
    setText(id: string, text: string): void;
    /** Change a node's note. */
    setNote(id: string, note: string): void;
    /** Set a node's accent color; pass `undefined` to clear it back to the default. */
    setColor(id: string, color: string | undefined): void;
    /** Remove a subtree. */
    remove(id: string): void;
    /** Toggle (or set) a node's collapsed flag. */
    toggleCollapse(id: string, value?: boolean): void;
    /** Move a subtree under a new parent. */
    move(id: string, newParentId: string, index?: number): void;
    /** Replace the whole map (e.g. after an import). Resets nothing but the current state. */
    replace(map: MindMap): void;
    canUndo(): boolean;
    canRedo(): boolean;
    undo(): void;
    redo(): void;
}
/** Convenience factory. */
export declare function createStore(root: MindNode | string): MindMapStore;
