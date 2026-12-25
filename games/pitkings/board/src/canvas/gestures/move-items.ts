import { distance, type Point } from "../../model/geometry";
import type { Item, ItemId } from "../../model/items";
import { commit, getBoard, previewItems, protectFields, setBoard } from "../../state/board";
import { select } from "../../state/item-actions";
import type { Gesture, PointerSample } from "./gesture";

/** On-screen pixels the pointer may wander before a click turns into a drag. */
const DRAG_THRESHOLD = 4;

type MovableItem = Exclude<Item, { t: "link" }>;

function movableItems(ids: Iterable<ItemId>): [ItemId, MovableItem][] {
	const { items } = getBoard();
	return [...ids].flatMap((id): [ItemId, MovableItem][] => {
		const item = items.get(id);
		return item && item.t !== "link" ? [[id, item]] : [];
	});
}

/** Drags the whole selection. A press without a drag selects just the item under the pointer. */
export function startMove(pressedId: ItemId, start: PointerSample): Gesture {
	const isAdding = start.event.shiftKey;
	const origins = new Map<ItemId, Point>(
		movableItems(getBoard().selection).map(([id, { x, y }]) => [id, { x, y }]),
	);
	const releases = [...origins.keys()].map((id) => protectFields(id, ["x", "y"]));
	let hasMoved = false;

	const place = (offset: Point) => {
		// Read the items afresh: other fields may have changed remotely during the drag.
		previewItems(
			movableItems(origins.keys()).map(([id, item]) => {
				const origin = origins.get(id) ?? item;
				const x = Math.round(origin.x + offset.x);
				return [id, { ...item, x, y: Math.round(origin.y + offset.y) }];
			}),
		);
	};
	const release = () => {
		for (const stop of releases) stop();
	};

	return {
		move({ screen, world }) {
			if (!hasMoved && distance(start.screen, screen) < DRAG_THRESHOLD) return;
			if (!hasMoved) setBoard({ interaction: { kind: "move" } });
			hasMoved = true;
			place({ x: world.x - start.world.x, y: world.y - start.world.y });
		},
		end() {
			if (hasMoved) {
				commit(
					movableItems(origins.keys()).map(([id, after]) => ({
						id,
						before: { ...after, ...origins.get(id) },
						after,
					})),
				);
			} else if (!isAdding) {
				select([pressedId]);
			}
			release();
		},
		cancel() {
			place({ x: 0, y: 0 });
			release();
		},
	};
}
