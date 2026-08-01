/**
 * Markdown import/export.
 *
 * A map serializes to an indented bullet list — the format people already use
 * for outlines, so it round-trips cleanly and pastes into any editor. Two
 * spaces of indentation per level; the first bullet is the root.
 *
 * Example:
 *   - My ideas
 *     - First branch
 *       - Detail
 *     - Second branch
 */
import { type MindNode } from "../model.js";
/** Serialize a tree to an indented Markdown bullet list. */
export declare function toMarkdown(root: MindNode): string;
/**
 * Parse an indented bullet list back into a tree.
 *
 * If the text has a single top-level bullet, it becomes the root. If it has
 * several (or none), they are wrapped under a synthetic root titled `rootText`.
 */
export declare function fromMarkdown(text: string, rootText?: string): MindNode;
