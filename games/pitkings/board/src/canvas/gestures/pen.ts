import type { Point } from "../../model/geometry";
import { setBoard } from "../../state/board";
import { addInk } from "../../state/item-actions";
import { type Gesture, type PointerSample, samplePointer } from "./gesture";

export function startPen(start: PointerSample): Gesture {
	let points: Point[] = [start.world];
	return {
		move({ event }) {
			// The browser merges fast pen movement into one event per frame; ask for all of it.
			const merged = event.getCoalescedEvents?.() ?? [];
			const events = merged.length > 0 ? merged : [event];
			points = [...points, ...events.map((each) => samplePointer(each).world)];
			setBoard({ interaction: { kind: "pen", points } });
		},
		end: () => addInk(points),
		cancel: () => undefined,
	};
}
