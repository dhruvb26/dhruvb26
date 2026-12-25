import type { ItemId } from "../../model/items";
import { commit, getBoard, previewItems, protectFields, setBoard } from "../../state/board";
import type { Gesture, PointerSample } from "./gesture";

const MIN_WIDTH = 90;

/** Changes a card's width. Images keep their proportions; notes reflow to a new height. */
export function startResize(id: ItemId, start: PointerSample): Gesture | null {
	const original = getBoard().items.get(id);
	if (original?.t !== "note" && original?.t !== "img") return null;
	const release = protectFields(id, ["w", "h"]);

	const resizeTo = (width: number) => {
		const item = getBoard().items.get(id);
		const w = Math.max(MIN_WIDTH, Math.round(width));
		if (item?.t === "note") previewItems([[id, { ...item, w }]]);
		if (item?.t === "img" && original.t === "img") {
			const h = Math.max(1, Math.round((w * original.h) / original.w));
			previewItems([[id, { ...item, w, h }]]);
		}
	};
	const originalSize = original.t === "img" ? { w: original.w, h: original.h } : { w: original.w };

	return {
		move({ world }) {
			setBoard({ interaction: { kind: "resize" } });
			resizeTo(original.w + world.x - start.world.x);
		},
		end() {
			const after = getBoard().items.get(id);
			if (after && "w" in after && after.w !== original.w) {
				commit([{ id, before: { ...after, ...originalSize }, after }]);
			}
			release();
		},
		cancel() {
			const item = getBoard().items.get(id);
			if (item) previewItems([[id, { ...item, ...originalSize }]]);
			release();
		},
	};
}
