export interface Point {
	x: number;
	y: number;
}

export interface Size {
	w: number;
	h: number;
}

export type Box = Point & Size;

export function clamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, value));
}

export function distance(a: Point, b: Point): number {
	return Math.hypot(b.x - a.x, b.y - a.y);
}

export function lerp(a: Point, b: Point, t: number): Point {
	return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function centerOf(box: Box): Point {
	return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
}

export function grow(box: Box, by: number): Box {
	return { x: box.x - by, y: box.y - by, w: box.w + by * 2, h: box.h + by * 2 };
}

export function contains(box: Box, { x, y }: Point): boolean {
	return x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h;
}

export function intersects(a: Box, b: Box): boolean {
	return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function boxFromCorners(a: Point, b: Point): Box {
	return {
		x: Math.min(a.x, b.x),
		y: Math.min(a.y, b.y),
		w: Math.abs(a.x - b.x),
		h: Math.abs(a.y - b.y),
	};
}

/** The smallest box around all the given boxes, or null when there are none. */
export function unionOf(boxes: Iterable<Box>): Box | null {
	let left = Number.POSITIVE_INFINITY;
	let top = Number.POSITIVE_INFINITY;
	let right = Number.NEGATIVE_INFINITY;
	let bottom = Number.NEGATIVE_INFINITY;
	for (const box of boxes) {
		left = Math.min(left, box.x);
		top = Math.min(top, box.y);
		right = Math.max(right, box.x + box.w);
		bottom = Math.max(bottom, box.y + box.h);
	}
	return left === Number.POSITIVE_INFINITY
		? null
		: { x: left, y: top, w: right - left, h: bottom - top };
}
