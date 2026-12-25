import { type ArrowRoute, routeArrow } from "./arrow-route";
import { type Box, grow } from "./geometry";
import type { Item, ItemId } from "./items";
import { spreadAlong } from "./spread-ends";

type Axis = "x" | "y";

/** One end of an arrow, resting against one side of a card. */
interface ArrowEnd {
	linkId: ItemId;
	which: "start" | "end";
	/** Identifies the card and which of its sides the end rests on. */
	side: string;
	/** The axis the end can slide along. */
	axis: Axis;
	/** Where the end sits on the other axis: just off the card's edge. */
	level: number;
	/** The stretch of the side it can slide within. */
	from: number;
	length: number;
	at: number;
	/** Where the arrow is heading, along the same axis. Settles ties so arrows don't cross. */
	toward: number;
	weight: number;
}

/** Short straight arrows look worst when nudged, so they hold their ground. */
const HOP_WEIGHT = 8;
/** A picked image has an outline drawn outside its box. */
const PICK_OUTLINE = 6;
/** How near a corner an end may be claimed by either side. */
const CORNER_SIZE = 12;

/** The lines arrows rest on: `gap` outside each side of the card. */
function sidesOf({ x, y, w, h }: Box, gap: number): { name: string; axis: Axis; level: number }[] {
	return [
		{ name: "left", axis: "y", level: x - gap },
		{ name: "right", axis: "y", level: x + w + gap },
		{ name: "top", axis: "x", level: y - gap },
		{ name: "bottom", axis: "x", level: y + h + gap },
	];
}

function describeEnd(
	linkId: ItemId,
	which: ArrowEnd["which"],
	route: ArrowRoute,
	cardId: ItemId,
	card: Box,
): ArrowEnd {
	const point = route[which];
	const other = which === "start" ? route.end : route.start;
	// At a corner two sides are about equally near; take the one that faces the other card.
	const isSideways = Math.abs(other.x - point.x) >= Math.abs(other.y - point.y);
	const sides = sidesOf(card, route.gap).map((side) => ({
		...side,
		distance:
			Math.abs(point[side.axis === "x" ? "y" : "x"] - side.level) +
			((side.axis === "y") === isSideways ? 0 : CORNER_SIZE),
	}));
	const { name, axis, level } = sides.reduce((a, b) => (b.distance < a.distance ? b : a));
	return {
		linkId,
		which,
		side: `${cardId}/${name}`,
		axis,
		level,
		from: card[axis],
		length: axis === "y" ? card.h : card.w,
		at: point[axis],
		toward: other[axis],
		weight: route.isHop ? HOP_WEIGHT : 1,
	};
}

function placeEnd(route: ArrowRoute, { which, axis, level }: ArrowEnd, at: number): ArrowRoute {
	const old = route[which];
	const placed = axis === "x" ? { x: at, y: level } : { x: level, y: at };
	// Moving the control half as far keeps the bow, and keeps straight arrows straight.
	const control = {
		x: route.control.x + (placed.x - old.x) / 2,
		y: route.control.y + (placed.y - old.y) / 2,
	};
	return { ...route, control, [which]: placed };
}

function groupBySide(ends: ArrowEnd[]): ArrowEnd[][] {
	const groups = new Map<string, ArrowEnd[]>();
	for (const end of ends) {
		const group = groups.get(end.side);
		if (group) group.push(end);
		else groups.set(end.side, [end]);
	}
	return [...groups.values()];
}

function byPosition(a: ArrowEnd, b: ArrowEnd): number {
	return a.at - b.at || a.toward - b.toward || (a.linkId < b.linkId ? -1 : 1);
}

function linkableBox(item: Item | undefined, box: Box | undefined): Box | null {
	if (!box) return null;
	return item?.t === "img" && item.mark === "pick" ? grow(box, PICK_OUTLINE) : box;
}

/**
 * Lays out every arrow on the board: first each on its own, then the ends that share a side of a
 * card are fanned out, clear of its corners, so they don't pile onto one point.
 */
export function layoutLinks(
	items: ReadonlyMap<ItemId, Item>,
	boxes: ReadonlyMap<ItemId, Box>,
): Map<ItemId, ArrowRoute> {
	const routes = new Map<ItemId, ArrowRoute>();
	const ends: ArrowEnd[] = [];
	const cards = [...boxes.values()];

	for (const [id, link] of items) {
		if (link.t !== "link" || link.a === link.b) continue;
		const a = linkableBox(items.get(link.a), boxes.get(link.a));
		const b = linkableBox(items.get(link.b), boxes.get(link.b));
		if (!(a && b)) continue;
		const route = routeArrow(a, b, cards);
		routes.set(id, route);
		ends.push(describeEnd(id, "start", route, link.a, a), describeEnd(id, "end", route, link.b, b));
	}

	for (const group of groupBySide(ends)) {
		group.sort(byPosition);
		const spots = spreadAlong(group, group[0].from, group[0].length);
		group.forEach((end, i) => {
			const route = routes.get(end.linkId);
			if (route) routes.set(end.linkId, placeEnd(route, end, spots[i]));
		});
	}
	return routes;
}
