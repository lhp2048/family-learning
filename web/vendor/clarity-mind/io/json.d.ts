/**
 * JSON import/export with validation.
 *
 * The on-disk shape is versioned so future changes can migrate old files.
 */
import type { MindMap } from "../model.js";
export declare const FORMAT_VERSION: 1;
/** Serialize a map to a JSON string. */
export declare function toJSON(map: MindMap, pretty?: boolean): string;
/** Parse and validate a JSON string into a map. Throws on malformed input. */
export declare function fromJSON(text: string): MindMap;
