import { distance } from "../../model/geometry";
import { setBoard } from "../../state/board";
import { panBy } from "../../state/view-actions";
import type { Gesture, PointerSample } from "./gesture";

const TAP_DISTANCE = 6;

export function startPan(start: PointerSample, { onTap }: { onTap?: () => void } = {}): Gesture {
	let last = start.screen;
	let isTap = true;
	setBoard({ interaction: { kind: "pan" } });
	return {
		move({ screen }) {
			if (distance(start.screen, screen) > TAP_DISTANCE) isTap = false;
			panBy(screen.x - last.x, screen.y - last.y);
			last = screen;
		},
		end() {
			if (isTap) onTap?.();
		},
		// Panning has no result to take back; the pinch that cancels it carries on from here.
		cancel: () => undefined,
	};
}
