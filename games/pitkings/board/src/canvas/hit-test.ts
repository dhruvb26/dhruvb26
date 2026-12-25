import type { Point } from "../model/geometry";
import { type ItemId, isCard } from "../model/items";
import { getBoard } from "../state/board";

export interface Hit {
	id: ItemId;
	isGrip: boolean;
}

/**
 * What lies under a point on screen. Asks the document instead of trusting `event.target`, which
 * always names the stage while the stage has captured the pointer.
 */
export function hitTest({ x, y }: Point): Hit | null {
	const element = document.elementFromPoint(x, y);
	const id = element?.closest("[data-item-id]")?.getAttribute("data-item-id");
	return element && id ? { id, isGrip: element.closest("[data-grip]") !== null } : null;
}

export function cardAt(point: Point): ItemId | null {
	const hit = hitTest(point);
	return hit && isCard(getBoard().items.get(hit.id)) ? hit.id : null;
}
