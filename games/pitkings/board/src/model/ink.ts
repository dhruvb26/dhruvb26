import { getStroke, type StrokeOptions } from "perfect-freehand";
import { type Box, distance, type Point, unionOf } from "./geometry";
import type { InkItem } from "./items";

/** `size` is in world units: ink belongs to the drawing, so it scales with the board. */
const STROKE: StrokeOptions = {
	size: 4.5,
	thinning: 0.45,
	smoothing: 0.65,
	streamline: 0.45,
	simulatePressure: true,
};

/** Samples closer than this (world units) add file size and hand tremor, not shape. */
const MIN_SAMPLE_DISTANCE = 2;

/** SVG path of the stroke's outline, to be filled. Points are [x, y] pairs. */
export function inkPath(points: number[][], isComplete = true): string {
	const outline = getStroke(points, { ...STROKE, last: isComplete });
	if (outline.length < 4) return "";
	const at = (i: number) => outline[i % outline.length];
	const pair = (x: number, y: number) => `${x.toFixed(2)},${y.toFixed(2)}`;
	// Curving through the midpoints of the outline, with the outline points as controls, keeps the
	// edge free of corners.
	const midpoint = (i: number) =>
		pair((at(i)[0] + at(i + 1)[0]) / 2, (at(i)[1] + at(i + 1)[1]) / 2);
	const curves = outline.map((_, i) => `Q${pair(at(i + 1)[0], at(i + 1)[1])} ${midpoint(i + 1)}`);
	return `M${midpoint(0)}${curves.join("")}Z`;
}

/** Plain centre line of the stroke, used as a hit target. */
export function centerLine(points: number[][]): string {
	return `M${points.map(([x, y]) => `${x},${y}`).join("L")}`;
}

export function toPairs(pts: number[]): number[][] {
	const pairs: number[][] = [];
	for (let i = 0; i + 1 < pts.length; i += 2) pairs.push([pts[i], pts[i + 1]]);
	return pairs;
}

export function inkBounds(ink: InkItem): Box {
	const dots = toPairs(ink.pts).map(([dx, dy]) => ({ x: ink.x + dx, y: ink.y + dy, w: 0, h: 0 }));
	return unionOf(dots) ?? { x: ink.x, y: ink.y, w: 0, h: 0 };
}

/** Drops samples that barely move, but always keeps the first and last. */
function thinOut(points: Point[]): Point[] {
	const kept = [points[0]];
	points.forEach((point, i) => {
		const isLast = i === points.length - 1;
		if (isLast || distance(kept[kept.length - 1], point) >= MIN_SAMPLE_DISTANCE) kept.push(point);
	});
	return kept;
}

export function createInk(points: Point[]): InkItem {
	const kept = thinOut(points);
	const x = Math.round(Math.min(...kept.map((point) => point.x)));
	const y = Math.round(Math.min(...kept.map((point) => point.y)));
	// A tenth of a unit: whole units would show as stair-steps once zoomed in.
	const offset = (value: number) => Math.round(value * 10) / 10;
	const pts = kept.flatMap((point) => [offset(point.x - x), offset(point.y - y)]);
	return { t: "ink", by: "you", x, y, pts, open: true };
}
