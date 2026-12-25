import { ARROW_GAP, type ArrowRoute, pointOnRoute } from "./arrow-route";
import { clamp, distance, lerp, type Point } from "./geometry";

export interface ArrowShape {
	/** The curve, from one card to the tip. */
	shaft: string;
	/** Open "V": two strokes that meet at the tip. */
	head: string;
	strokeWidth: number;
}

/** In on-screen pixels, so arrows look the same at every zoom. */
const ARROW_WEIGHT = 1.9;
const HEAD_LENGTH = 11;
const HEAD_SPREAD = Math.PI / 6.5;

/**
 * World units per on-screen pixel, so arrows keep one weight on screen while the board zooms.
 * Capped, or arrows would outgrow the cards on a board zoomed far out.
 */
export function screenUnit(zoom: number): number {
	return clamp(1 / zoom, 0.25, 3.4);
}

const pair = ({ x, y }: Point) => `${x.toFixed(2)},${y.toFixed(2)}`;

/** The piece of the curve between parameters `t0` and `t1`; also a quadratic curve. */
function subRoute(route: ArrowRoute, t0: number, t1: number): ArrowRoute {
	const { start, control, end } = route;
	const middle = lerp(lerp(start, control, t0), lerp(control, end, t0), t1);
	return {
		...route,
		start: pointOnRoute(route, t0),
		control: middle,
		end: pointOnRoute(route, t1),
	};
}

/** Curve parameter of the point that lies `reach` away from the tip. */
function parameterBeforeTip(route: ArrowRoute, reach: number): number {
	let low = 0;
	let high = 1;
	for (let i = 0; i < 16; i++) {
		const middle = (low + high) / 2;
		if (distance(pointOnRoute(route, middle), route.end) > reach) low = middle;
		else high = middle;
	}
	return low;
}

/** The route's own gap shrinks on screen when zoomed out, so trim the curve to make up for it. */
function keepGapOnScreen(route: ArrowRoute, unit: number): ArrowRoute {
	const missing = ARROW_GAP * (unit - 1);
	// A hop has no length to spare.
	if (missing <= 0 || route.isHop) return route;
	const share = Math.min(0.15, missing / (distance(route.start, route.end) || 1));
	return subRoute(route, share, 1 - share);
}

export function arrowShape(fullRoute: ArrowRoute, unit: number): ArrowShape {
	const route = keepGapOnScreen(fullRoute, unit);
	const { start, control, end } = route;
	const length = Math.min(HEAD_LENGTH * unit, distance(start, end) * 0.55);
	// A head squeezed onto a very short arrow needs a finer line, or it fills up into a blob.
	const squeeze = length / (HEAD_LENGTH * unit);
	// Aim the head along the stretch of curve it covers rather than the tangent at the very tip, so
	// both strokes sit evenly around the line even on a tight bend.
	const neck = pointOnRoute(route, parameterBeforeTip(route, length));
	const angle = Math.atan2(neck.y - end.y, neck.x - end.x);
	const barb = (side: number): Point => ({
		x: end.x + Math.cos(angle + side * HEAD_SPREAD) * length,
		y: end.y + Math.sin(angle + side * HEAD_SPREAD) * length,
	});
	return {
		shaft: `M${pair(start)}Q${pair(control)} ${pair(end)}`,
		strokeWidth: ARROW_WEIGHT * unit * Math.sqrt(squeeze),
		head: `M${pair(barb(1))}L${pair(end)}L${pair(barb(-1))}`,
	};
}
