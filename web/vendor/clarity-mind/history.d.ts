/**
 * A tiny generic undo/redo stack.
 *
 * Because every model operation returns a new immutable tree, "undo" is just
 * "point back at the previous snapshot" — no inverse commands needed.
 */
export declare class History<T> {
    private stack;
    private index;
    private readonly limit;
    constructor(initial: T, limit?: number);
    /** The current state. */
    get current(): T;
    /** Push a new state, discarding any redo history beyond the current point. */
    push(state: T): void;
    canUndo(): boolean;
    canRedo(): boolean;
    /** Step back one state (no-op if none). Returns the new current state. */
    undo(): T;
    /** Step forward one state (no-op if none). Returns the new current state. */
    redo(): T;
}
