import type { Point } from "../../model/geometry";
import { toWorld } from "../../model/view";
import { getBoard } from "../../state/board";

export interface PointerSample {
	screen: Point;
	world: Point;
	event: PointerEvent;
}

/** One press-drag-release. `cancel` must leave the board as if it never happened. */
export interface Gesture {
	move(pointer: PointerSample): void;
	end(pointer: PointerSample): void;
	cancel(): void;
}

export function samplePointer(event: PointerEvent): PointerSample {
	const screen = { x: event.clientX, y: event.clientY };
	return { screen, world: toWorld(getBoard().view, screen), event };
}
