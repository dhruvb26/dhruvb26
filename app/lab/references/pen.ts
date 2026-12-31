import { Reenie_Beanie } from "next/font/google";

export const pen = Reenie_Beanie({ subsets: ["latin"], weight: "400" });

export type PenPoint = [x: number, y: number];
/** Start, two bend points, end. */
export type PenCurve = [PenPoint, PenPoint, PenPoint, PenPoint];

/** Repeatable noise, so the lines wobble the same way on every render. */
const noise = (seed: number) => {
	const n = Math.sin(seed * 127.1) * 43758.5453;
	return (n - Math.floor(n)) * 2 - 1;
};

const line = (points: PenPoint[]) =>
	points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

export function pointOnCurve([a, b, c, d]: PenCurve, t: number): PenPoint {
	const u = 1 - t;
	const on = (axis: 0 | 1) =>
		u ** 3 * a[axis] + 3 * u * u * t * b[axis] + 3 * u * t * t * c[axis] + t ** 3 * d[axis];
	return [on(0), on(1)];
}

/** Pen stroke along a curve, drifting slowly off the true line. */
export function penStroke(curve: PenCurve, seed: number, size = 1) {
	const steps = 28;
	const points = Array.from({ length: steps + 1 }, (_, i): PenPoint => {
		const t = i / steps;
		const drift = Math.sin(t * Math.PI) * 2.2;
		const [x, y] = pointOnCurve(curve, t);
		const wobble = (axis: number) =>
			(Math.sin(t * 9 + seed * 2 + axis * 1.7) * drift + noise(seed * 50 + i * 2 + axis) * 0.5) *
			size;
		return [x + wobble(0), y + wobble(1)];
	});
	return line(points);
}

/** A stroke that ends in a two-flick head. */
export function penArrow(curve: PenCurve, seed: number, size = 1) {
	const [, , c, d] = curve;
	const angle = Math.atan2(d[1] - c[1], d[0] - c[0]);
	const flick = (turn: number, length: number): PenPoint => [
		d[0] - Math.cos(angle + turn) * length * size,
		d[1] - Math.sin(angle + turn) * length * size,
	];
	const head = [flick(0.55 + noise(seed) * 0.1, 25), d, flick(-0.5 + noise(seed + 9) * 0.1, 22)];
	return penStroke(curve, seed, size) + line(head);
}

/** A quick circle that overshoots its start, the way people ring things in notes. */
export function penLoop([x, y]: PenPoint, [rx, ry]: PenPoint, seed: number) {
	const steps = 44;
	const points = Array.from({ length: steps + 1 }, (_, i): PenPoint => {
		const t = i / steps;
		const angle = -2.2 + t * Math.PI * 2.25;
		const grow = 0.95 + t * 0.1 + Math.sin(t * 7 + seed) * 0.015;
		return [x + Math.cos(angle) * rx * grow, y + Math.sin(angle) * ry * grow];
	});
	return line(points);
}
