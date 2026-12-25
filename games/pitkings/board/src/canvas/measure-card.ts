import type { ItemId } from "../model/items";
import { forgetCardSize, setCardSizes } from "../state/board";

const ids = new WeakMap<Element, ItemId>();

/**
 * One observer for all cards. It reports text edits, wrapped captions, loaded fonts and resizes
 * alike, which is what keeps arrows attached to the real edge of a card. Sizes are in world units:
 * the zoom is a transform, which layout doesn't see.
 */
const observer = new ResizeObserver((entries) => {
	setCardSizes(
		entries.flatMap(({ target, borderBoxSize: [size] }) => {
			const id = ids.get(target);
			const isAttached = id && target.isConnected;
			return isAttached ? [[id, { w: size.inlineSize, h: size.blockSize }]] : [];
		}),
	);
});

/** Starts measuring a card. Returns a function that stops. */
export function measureCard(id: ItemId, element: Element): () => void {
	ids.set(element, id);
	observer.observe(element);
	return () => {
		observer.unobserve(element);
		forgetCardSize(id);
	};
}
