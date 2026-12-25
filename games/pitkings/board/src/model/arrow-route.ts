import { getBoxToBoxArrow } from "perfect-arrows";
import { type Box, centerOf, contains, distance, grow, lerp, type Point } from "./geometry";

/** A quadratic curve from one card's border to another's. `end` is the arrow's tip. */
export interface ArrowRoute {
	start: Point;
	control: Point;
	end: Point;
	/** Space left between the arrow and each card. */
	gap: number;
	/** A straight arrow across the narrow space between two neighbouring cards. */
	isHop: boolean;
}

/** Air between a card's border and the arrow, in world units. */
export const ARROW_GAP = 9;
const MIN_DETOUR_GAP = 5;
/** Cards must share at least this much of a side to count as neighbours. */
const MIN_SHARED_SIDE = 24;
const SHORT_HOP = 80;
/**
 * perfect-arrows swings the arrow round to another side of the card once the space between two
 * cards is under a quarter of the distance between their centres. Go straight across before that.
 */
const RELATIVELY_SHORT_HOP = 0.28;

const CURVE = { bow: 0.06, stretch: 0.22, stretchMin: 80, stretchMax: 700 };

export function pointOnRoute({ start, control, end }: ArrowRoute, t: number): Point {
	return lerp(lerp(start, control, t), lerp(control, end, t), t);
}

function straight(start: Point, end: Point, gap: number, isHop: boolean): ArrowRoute {
	return { start, control: lerp(start, end, 0.5), end, gap, isHop };
}

/** How much two ranges share; negative when there is space between them. */
function overlap(a0: number, aLength: number, b0: number, bLength: number): number {
	return Math.min(a0 + aLength, b0 + bLength) - Math.max(a0, b0);
}

/** Straight arrow between cards that sit side by side, or null if they don't, or are far apart. */
function hopAcross(a: Box, b: Box): ArrowRoute | null {
	const space = -overlap(a.x, a.w, b.x, b.w);
	const shared = overlap(a.y, a.h, b.y, b.h);
	if (space <= 0 || shared < Math.min(MIN_SHARED_SIDE, a.h, b.h)) return null;
	const isShort =
		space < SHORT_HOP || space < distance(centerOf(a), centerOf(b)) * RELATIVELY_SHORT_HOP;
	if (!isShort) return null;
	const y = Math.max(a.y, b.y) + shared / 2;
	const gap = Math.min(ARROW_GAP, space * 0.15);
	const isRightward = a.x < b.x;
	const start = { x: isRightward ? a.x + a.w + gap : a.x - gap, y };
	const end = { x: isRightward ? b.x - gap : b.x + b.w + gap, y };
	return straight(start, end, gap, true);
}

/** Swaps the axes, so the side-by-side case also serves cards stacked on top of each other. */
function transpose({ x, y, w, h }: Box): Box {
	return { x: y, y: x, w: h, h: w };
}

function shortHop(a: Box, b: Box): ArrowRoute | null {
	const sideways = hopAcross(a, b);
	if (sideways) return sideways;
	const upright = hopAcross(transpose(a), transpose(b));
	if (!upright) return null;
	const swap = ({ x, y }: Point) => ({ x: y, y: x });
	return straight(swap(upright.start), swap(upright.end), upright.gap, true);
}

function curved(a: Box, b: Box, flip: boolean): ArrowRoute | null {
	const spaceX = Math.max(0, -overlap(a.x, a.w, b.x, b.w));
	const spaceY = Math.max(0, -overlap(a.y, a.h, b.y, b.h));
	const gap = Math.min(ARROW_GAP, Math.hypot(spaceX, spaceY) * 0.2);
	const options = { ...CURVE, padStart: gap, padEnd: gap, flip };
	try {
		const arrow = getBoxToBoxArrow(a.x, a.y, a.w, a.h, b.x, b.y, b.w, b.h, options);
		if (!arrow.every(Number.isFinite)) return null;
		const [sx, sy, cx, cy, ex, ey] = arrow;
		return {
			start: { x: sx, y: sy },
			control: { x: cx, y: cy },
			end: { x: ex, y: ey },
			// Overlapping cards leave no space to share, but the arrow goes round them and has room.
			gap: Math.max(MIN_DETOUR_GAP, gap),
			isHop: false,
		};
	} catch {
		// The library throws when its ray misses a very thin box.
		return null;
	}
}

/** How many samples along the route land on a card. */
function samplesOnCards(route: ArrowRoute, cards: Box[]): number {
	let count = 0;
	for (let i = 1; i < 16; i++) {
		const point = pointOnRoute(route, i / 16);
		if (cards.some((card) => contains(card, point))) count++;
	}
	return count;
}

/** Routes an arrow from `a` to `b`, bowing to whichever side runs over fewer of `cards`. */
export function routeArrow(a: Box, b: Box, cards: Box[]): ArrowRoute {
	const hop = shortHop(a, b);
	if (hop) return hop;
	const natural = curved(a, b, false);
	const flipped = curved(a, b, true);
	if (!(natural && flipped)) {
		return natural ?? flipped ?? straight(centerOf(a), centerOf(b), 0, false);
	}
	const obstacles = cards.map((card) => grow(card, -1));
	return samplesOnCards(flipped, obstacles) < samplesOnCards(natural, obstacles)
		? flipped
		: natural;
}
