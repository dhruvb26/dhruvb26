import { type Box, type Size, unionOf } from "../model/geometry";
import { inkBounds } from "../model/ink";
import { type Item, type ItemId, isCard } from "../model/items";
import { layoutLinks } from "../model/link-layout";

type Items = ReadonlyMap<ItemId, Item>;
type Sizes = ReadonlyMap<ItemId, Size>;

/** Remembers the last answer, so components can share one calculation per change. */
function rememberLast<Result>(calculate: (items: Items, sizes: Sizes) => Result) {
	let last: { items: Items; sizes: Sizes; result: Result } | null = null;
	return (items: Items, sizes: Sizes): Result => {
		if (last?.items !== items || last.sizes !== sizes) {
			last = { items, sizes, result: calculate(items, sizes) };
		}
		return last.result;
	};
}

/** Boxes of all measured cards, in world units. */
export const cardBoxes = rememberLast((items, sizes) => {
	const boxes = new Map<ItemId, Box>();
	for (const [id, item] of items) {
		const size = sizes.get(id);
		if (size && isCard(item)) boxes.set(id, { x: item.x, y: item.y, ...size });
	}
	return boxes;
});

export const linkRoutes = rememberLast((items, sizes) =>
	layoutLinks(items, cardBoxes(items, sizes)),
);

/** Boxes of everything that can be moved: cards and ink. */
export const itemBoxes = rememberLast((items, sizes) => {
	const boxes = new Map(cardBoxes(items, sizes));
	for (const [id, item] of items) if (item.t === "ink") boxes.set(id, inkBounds(item));
	return boxes;
});

/** Items with this id prefix make up the area about current work, where a first visit starts. */
const NOW_PREFIX = "now-";

export const nowBounds = rememberLast((items, sizes) => {
	const boxes = [...itemBoxes(items, sizes)].filter(([id]) => id.startsWith(NOW_PREFIX));
	return unionOf(boxes.map(([, box]) => box));
});

export const contentBounds = rememberLast((items, sizes) =>
	unionOf(itemBoxes(items, sizes).values()),
);
