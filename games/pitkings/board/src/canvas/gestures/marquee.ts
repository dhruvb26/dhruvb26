import { boxFromCorners } from "../../model/geometry";
import type { ItemId } from "../../model/items";
import { getBoard, setBoard } from "../../state/board";
import { select, selectWithin } from "../../state/item-actions";
import type { Gesture, PointerSample } from "./gesture";

/** Rubber-band selection. Holding Shift adds to what is already selected. */
export function startMarquee(start: PointerSample): Gesture {
	const before = getBoard().selection;
	const kept: ReadonlySet<ItemId> = start.event.shiftKey ? before : new Set();
	select(kept);
	return {
		move({ screen, world }) {
			const box = boxFromCorners(start.screen, screen);
			setBoard({ interaction: { kind: "marquee", box } });
			selectWithin(boxFromCorners(start.world, world), kept);
		},
		end: () => undefined,
		cancel: () => select(before),
	};
}
