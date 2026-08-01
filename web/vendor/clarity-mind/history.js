/**
 * A tiny generic undo/redo stack.
 *
 * Because every model operation returns a new immutable tree, "undo" is just
 * "point back at the previous snapshot" — no inverse commands needed.
 */
export class History {
    constructor(initial, limit = 200) {
        this.stack = [initial];
        this.index = 0;
        this.limit = Math.max(1, limit);
    }
    /** The current state. */
    get current() {
        return this.stack[this.index];
    }
    /** Push a new state, discarding any redo history beyond the current point. */
    push(state) {
        if (state === this.current)
            return;
        this.stack = this.stack.slice(0, this.index + 1);
        this.stack.push(state);
        this.index += 1;
        // Trim from the front if we exceed the limit.
        if (this.stack.length > this.limit) {
            const overflow = this.stack.length - this.limit;
            this.stack = this.stack.slice(overflow);
            this.index -= overflow;
        }
    }
    canUndo() {
        return this.index > 0;
    }
    canRedo() {
        return this.index < this.stack.length - 1;
    }
    /** Step back one state (no-op if none). Returns the new current state. */
    undo() {
        if (this.canUndo())
            this.index -= 1;
        return this.current;
    }
    /** Step forward one state (no-op if none). Returns the new current state. */
    redo() {
        if (this.canRedo())
            this.index += 1;
        return this.current;
    }
}
//# sourceMappingURL=history.js.map