import type { Vec } from "../types";

export const TAU = Math.PI * 2;

export const clamp = (value: number, min: number, max: number) =>
	Math.max(min, Math.min(max, value));

export const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;

export const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

/** Unit vector from `from` to `to`, plus the distance. Safe when the points coincide. */
export function direction(from: Vec, to: Vec): Vec & { distance: number } {
	const dx = to.x - from.x;
	const dy = to.y - from.y;
	const length = Math.hypot(dx, dy);
	const divisor = length || 1;
	return { x: dx / divisor, y: dy / divisor, distance: length };
}

/** Random number in [min, max) from the world's own generator. */
export const randomBetween = (random: () => number, min: number, max: number) =>
	min + random() * (max - min);
