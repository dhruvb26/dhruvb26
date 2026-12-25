/** A picture painted pixel by pixel, plus the colour ramps and noise everything is painted with. */
import { dither, hash } from "../../src/game/render/noise";

export { dither, hash };

export type Color = readonly [red: number, green: number, blue: number];

const color = (hex: string): Color => {
	const value = Number.parseInt(hex, 16);
	return [value >> 16, (value >> 8) & 255, value & 255];
};
const ramp = (hexes: string) => hexes.split(" ").map(color);

/** Dark to light. Stone and leaves use the exact colours of the platform picture. */
export const RAMPS = {
	stone: ramp(
		"211615 3a2a2a 563c3a 70524b 7f6158 957875 a98c76 bca187 cfb59c dfceb0 ebddb8 f3eacb",
	),
	grass: ramp("293b26 33582e 407536 678f30 9ea932 b9bd52"),
	/** Dry summer meadow outside the walls, and the greener patches in it. */
	field: ramp("8f7d4c a08f57 b1a163 c2b374 d2c58c e0d5a6"),
	meadow: ramp("66723a 78843f 8b9549 9fa556 b2b468 c4c17c"),
	sky: ramp("4c93d4 5fa3dc 78b4e3 94c5e9 b2d6ed cfe5ee e6efe8"),
	cloud: ramp("b9cfe0 d3dfe6 ebeee8 fbf8ec"),
	haze: ramp("7f9fae 93b0b8 a9c2c2 c1d3cc"),
	plaster: ramp("6f4a3c 93614a b98058 d39f6c e6bd87 f1d6a4"),
	tile: ramp("5c2b26 83392c a94f35 c46a42 d88a58"),
	red: ramp("4f1c22 7c2627 a83a30 c8573f"),
	cream: ramp("8c7860 bfa67f e0cb9f f6ead0"),
	blue: ramp("1f2f55 2f4a80 4a6fae 7a9cce"),
	brown: ramp("2e211e 4d372c 6f5140 94705a"),
	ochre: ramp("5a3d1e 8d6428 b98b3a d9b45c"),
	olive: ramp("2c3222 47502f 687244 8f9660"),
	white: ramp("8d8a86 bdb7aa e4dcc8 fbf6e6"),
	skin: ramp("8a5a42 b97f59 dda377 f0c39a"),
	black: ramp("17131a 2a232c 41373f 5e5257"),
} satisfies Record<string, Color[]>;
export type RampName = keyof typeof RAMPS;

export const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));
export const smooth = (from: number, to: number, value: number) => {
	const t = clamp((value - from) / (to - from), 0, 1);
	return t * t * (3 - 2 * t);
};

/** Pick a ramp step; only a thin strip between two steps is dithered. */
export function shade(name: RampName, level: number, x: number, y: number, strip = 0.35): Color {
	const steps = RAMPS[name];
	return steps[clamp(Math.round(level + dither(x, y) * strip), 0, steps.length - 1)];
}

/** Smooth noise, 0..1. */
export function noise(x: number, y: number, seed: number): number {
	const left = Math.floor(x);
	const top = Math.floor(y);
	const mix = (a: number, b: number, t: number) => a + (b - a) * t * t * (3 - 2 * t);
	const row = (r: number) => mix(hash(left, r, seed), hash(left + 1, r, seed), x - left);
	return mix(row(top), row(top + 1), y - top);
}

/** What stands in the sun's shadow keeps some blue light from the sky. */
export const shadowed = ([red, green, blue]: Color): Color => [
	Math.round(red * 0.6),
	Math.round(green * 0.57),
	Math.round(blue * 0.72),
];

export class Picture {
	readonly data: Uint8ClampedArray;

	constructor(
		readonly width: number,
		readonly height: number,
	) {
		this.data = new Uint8ClampedArray(width * height * 4);
	}

	set(x: number, y: number, [red, green, blue]: Color): void {
		if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
		const at = (Math.floor(y) * this.width + Math.floor(x)) * 4;
		this.data.set([red, green, blue, 255], at);
	}

	get(x: number, y: number): Color | null {
		if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
		const at = (y * this.width + x) * 4;
		return this.data[at + 3] ? [this.data[at], this.data[at + 1], this.data[at + 2]] : null;
	}

	rect(x: number, y: number, width: number, height: number, fill: Color): void {
		for (let row = 0; row < height; row++) {
			for (let column = 0; column < width; column++) this.set(x + column, y + row, fill);
		}
	}

	/** Copy part of another picture on top of this one. */
	stamp(
		source: Picture,
		left: number,
		top: number,
		{ from = 0, width = source.width, flip = false, dark = false } = {},
	): void {
		for (let y = 0; y < source.height; y++) {
			for (let x = 0; x < width; x++) {
				const found = source.get(from + (flip ? width - 1 - x : x), y);
				if (found) this.set(left + x, top + y, dark ? shadowed(found) : found);
			}
		}
	}

	/** A one-pixel outline around everything painted so far, inside the given box. */
	outline(line: Color, left = 0, top = 0, width = this.width, height = this.height): void {
		const edge: [number, number][] = [];
		const inside = (x: number, y: number) =>
			x >= left && y >= top && x < left + width && y < top + height && this.get(x, y);
		for (let y = top; y < top + height; y++) {
			for (let x = left; x < left + width; x++) {
				if (this.get(x, y)) continue;
				if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) {
					edge.push([x, y]);
				}
			}
		}
		for (const [x, y] of edge) this.set(x, y, line);
	}
}
