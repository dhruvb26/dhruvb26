import type { Box, Point } from "../model/geometry";
import type { ItemId } from "../model/items";

export type Tool = "select" | "hand" | "pen" | "note" | "arrow";

/** What the pointer is doing right now, including anything that has to be drawn for it. */
export type Interaction =
	| { kind: "pan" }
	| { kind: "move" }
	| { kind: "resize" }
	| { kind: "marquee"; box: Box }
	| { kind: "pen"; points: Point[] }
	| { kind: "link"; from: ItemId; over: ItemId | null; pointer: Point };
