import { getBoard, setBoard } from "../../state/board";
import { draftNote, select } from "../../state/item-actions";
import { cardAt, hitTest } from "../hit-test";
import { startLink } from "./draw-link";
import type { Gesture, PointerSample } from "./gesture";
import { startMarquee } from "./marquee";
import { startMove } from "./move-items";
import { startPan } from "./pan";
import { startPen } from "./pen";
import { startResize } from "./resize";

const MIDDLE_BUTTON = 1;

/** Places the note on release, so the press that made it can't take focus away from it. */
function startNote({ world }: PointerSample): Gesture {
	return {
		move: () => undefined,
		end() {
			setBoard({ tool: "select" });
			draftNote(world);
		},
		cancel: () => undefined,
	};
}

function startSelecting(start: PointerSample): Gesture | null {
	const hit = hitTest(start.screen);
	const { shiftKey, pointerType } = start.event;
	if (!hit) {
		if (pointerType === "touch") return startPan(start, { onTap: () => select([]) });
		return startMarquee(start);
	}
	if (hit.isGrip) return startResize(hit.id, start);

	const { selection } = getBoard();
	if (shiftKey && selection.has(hit.id)) {
		select([...selection].filter((id) => id !== hit.id));
		return null;
	}
	if (!selection.has(hit.id)) select(shiftKey ? [...selection, hit.id] : [hit.id]);
	return startMove(hit.id, start);
}

/** Decides what a press means, given the active tool and what is under the pointer. */
export function startGesture(start: PointerSample): Gesture | null {
	const { tool, isSpaceHeld } = getBoard();
	if (tool === "hand" || isSpaceHeld || start.event.button === MIDDLE_BUTTON) {
		return startPan(start);
	}
	switch (tool) {
		case "pen":
			return startPen(start);
		case "note":
			return startNote(start);
		case "arrow": {
			const card = cardAt(start.screen);
			return card ? startLink(card) : null;
		}
		case "select":
			return startSelecting(start);
	}
}
