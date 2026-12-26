/**
 * Draws a fighter from simple solid shapes, straight at sprite size: every view and every pose comes
 * from the same body, so nothing changes between frames except what moves. Shapes are covered with
 * points; each pixel shows the nearest one, in one of a few flat tones, with dark lines around parts.
 */
import { type Color, Picture } from "../picture";

/** A place on the body in pixels: to his own left, to his front, and up from the ground. */
export type Spot = readonly [left: number, front: number, up: number];
/** Lines, then dark to light. */
export type Ramp = readonly [line: Color, shade: Color, body: Color, light: Color, shine: Color];
/** Which ramp a point of a surface has. `darker` pushes it down by that many tones: folds. */
export interface Paint {
	ramp: Ramp;
	darker?: number;
	/** Always this tone, however the light falls: small details that must stay readable. */
	tone?: number;
	/** How far back it counts as being, so what covers it always does. */
	under?: number;
}

export const SIZE = 96;
const FOOT = { x: 48, y: 80 };
/** How much of height and of depth on the ground is left, seen from slightly above. */
const UPRIGHT = 0.95;
const GROUND = 0.34;
/** Towards the light: from the upper left, a little in front. */
const LIGHT = [-0.52, 0.5, 0.69] as const;

/** Where he faces: 0 is towards the viewer, 90 to the right, 180 away. */
export type Turn = number;

interface Sample {
	depth: number;
	part: number;
	paint: Paint;
	normal: [number, number, number];
}

const add = (a: Spot, b: Spot, by = 1): Spot => [
	a[0] + b[0] * by,
	a[1] + b[1] * by,
	a[2] + b[2] * by,
];
export const mix = (a: Spot, b: Spot, part: number): Spot =>
	add(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], part);
const length = (a: Spot) => Math.hypot(...a);
const unit = (a: Spot): Spot => {
	const size = length(a) || 1;
	return [a[0] / size, a[1] / size, a[2] / size];
};
const cross = (a: Spot, b: Spot): Spot => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0],
];

export class Puppet {
	private readonly samples = new Map<number, Sample>();
	private readonly stamps: { depth: number; draw: (picture: Picture) => void }[] = [];
	private part = 0;
	private readonly sin: number;
	private readonly cos: number;

	constructor(turn: Turn) {
		this.sin = Math.sin((turn / 180) * Math.PI);
		this.cos = Math.cos((turn / 180) * Math.PI);
	}

	/** Body directions to screen directions: right, towards the viewer, up. */
	private face([left, front, up]: Spot): [number, number, number] {
		return [front * this.sin + left * this.cos, front * this.cos - left * this.sin, up];
	}

	/** Where a spot lands in the picture, and how near it is. */
	place(spot: Spot): { x: number; y: number; depth: number } {
		const [right, near, up] = this.face(spot);
		return {
			x: FOOT.x + right,
			y: FOOT.y - up * UPRIGHT + near * GROUND,
			depth: near * UPRIGHT + up * GROUND,
		};
	}

	/** Everything added from here on belongs together: no lines inside it. */
	next(): this {
		this.part++;
		return this;
	}

	dot(spot: Spot, normal: Spot, paint: Paint): void {
		const { x, y, depth: distance } = this.place(spot);
		const depth = distance - (paint.under ?? 0);
		const [column, row] = [Math.floor(x), Math.floor(y)];
		if (column < 0 || row < 0 || column >= SIZE || row >= SIZE) return;
		const key = row * SIZE + column;
		const known = this.samples.get(key);
		if (known && known.depth >= depth) return;
		this.samples.set(key, { depth, part: this.part, paint, normal: this.face(normal) });
	}

	/**
	 * A limb: round, from one spot to the next with these thicknesses. `paint` is told how far along
	 * (0 to 1) and how far round (0 to 1, starting at the front) a point is.
	 */
	limb(
		from: Spot,
		to: Spot,
		thickness: (along: number) => number,
		paint: (along: number, round: number) => Paint,
	): void {
		const axis = unit(add(to, from, -1));
		const reference: Spot = Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
		const side = unit(cross(axis, reference));
		const ahead = cross(side, axis);
		const size = length(add(to, from, -1));
		const [start, end] = [thickness(0), thickness(1)];
		const ring = (middle: Spot, radius: number, lean: number, along: number) => {
			const around = Math.max(12, Math.ceil(radius * 18));
			for (let i = 0; i < around; i++) {
				const angle = (i / around) * Math.PI * 2;
				const out = add(
					[ahead[0] * Math.cos(angle), ahead[1] * Math.cos(angle), ahead[2] * Math.cos(angle)],
					side,
					Math.sin(angle),
				);
				const normal = unit(add(out, axis, lean));
				this.dot(add(middle, out, radius), normal, paint(along, i / around));
			}
		};
		const steps = Math.ceil(size * 3);
		for (let i = 0; i <= steps; i++) {
			const along = i / steps;
			ring(mix(from, to, along), thickness(along), 0, along);
		}
		// Round ends.
		for (let i = 0; i <= 14; i++) {
			const bend = (i / 14) * (Math.PI / 2);
			for (const [end_, radius, way, along] of [
				[from, start, -1, 0],
				[to, end, 1, 1],
			] as const) {
				const middle = add(end_, axis, way * radius * Math.sin(bend));
				ring(middle, radius * Math.cos(bend), way * Math.tan(Math.min(bend, 1.5)), along);
			}
		}
	}

	ball(middle: Spot, radii: Spot, paint: (normal: Spot) => Paint, turn = 0): void {
		const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
		for (let i = 0; i <= 40; i++) {
			const up = (i / 40 - 0.5) * Math.PI;
			for (let j = 0; j < 80; j++) {
				const round = (j / 80) * Math.PI * 2;
				const out: Spot = [
					Math.cos(up) * Math.sin(round),
					Math.cos(up) * Math.cos(round),
					Math.sin(up),
				];
				const [left, front, high] = [out[0] * radii[0], out[1] * radii[1], out[2] * radii[2]];
				const normal = unit([out[0] / radii[0], out[1] / radii[1], out[2] / radii[2]]);
				const spin = ([a, b, c]: Spot): Spot => [a * cos + b * sin, b * cos - a * sin, c];
				this.dot(add(middle, spin([left, front, high])), spin(normal), paint(out));
			}
		}
	}

	/** Flat pixel art on top of the shapes, in front of everything less near than `at`. */
	stamp(at: Spot, draw: (picture: Picture, x: number, y: number) => void): void {
		const { x, y, depth } = this.place(at);
		this.stamps.push({ depth, draw: (picture) => draw(picture, Math.round(x), Math.round(y)) });
	}

	/** Lone pixels take the tone of what surrounds them. */
	private tidy(tones: Map<number, number>): void {
		for (const [key, sample] of this.samples) {
			const own = tones.get(key);
			const around = [key - 1, key + 1, key - SIZE, key + SIZE].filter((other) => {
				const next = this.samples.get(other);
				return next?.part === sample.part && next.paint.ramp === sample.paint.ramp;
			});
			if (around.length < 3 || around.some((other) => tones.get(other) === own)) continue;
			tones.set(key, tones.get(around[0]) ?? 2);
		}
	}

	paint(outline: Color): Picture {
		const picture = new Picture(SIZE, SIZE);
		const near: [number, number][] = [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
		];
		const at = (x: number, y: number) =>
			x < 0 || y < 0 || x >= SIZE || y >= SIZE ? undefined : this.samples.get(y * SIZE + x);
		const tones = new Map<number, number>();
		for (const [key, { normal, paint }] of this.samples) {
			const lit = normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2];
			const tone = lit > 0.9 ? 4 : lit > 0.52 ? 3 : lit > 0.08 ? 2 : 1;
			tones.set(key, paint.tone ?? Math.max(1, tone - (paint.darker ?? 0)));
		}
		this.tidy(tones);
		const order = [...this.stamps].sort((a, b) => a.depth - b.depth);
		for (let y = 0; y < SIZE; y++) {
			for (let x = 0; x < SIZE; x++) {
				const here = at(x, y);
				if (!here) {
					if (near.some(([dx, dy]) => at(x + dx, y + dy))) picture.set(x, y, outline);
					continue;
				}
				const isEdge = near.some(([dx, dy]) => {
					const other = at(x + dx, y + dy);
					return other && other.part !== here.part && other.depth > here.depth + 0.6;
				});
				picture.set(x, y, here.paint.ramp[isEdge ? 0 : (tones.get(y * SIZE + x) ?? 2)]);
			}
		}
		for (const { draw } of order) draw(picture);
		return picture;
	}
}
