/** Deterministic noise, so the arena looks the same on every bake. */
import { clamp } from "../engine/math";
import type { ColorId } from "./palette";

/** 0..1 from up to three integers. */
export function hash(x: number, y = 0, seed = 0): number {
	let mixed =
		Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
	mixed = Math.imul(mixed ^ (mixed >>> 13), 1103515245);
	return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Ordered-dither threshold for a pixel, centred on 0 (-0.5..0.5). */
export const dither = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;

/** Pick a ramp step. Bands stay flat; only a thin strip where two bands meet is dithered. */
export function band(steps: ColorId[], level: number, x: number, y: number, strip = 0.3): ColorId {
	return steps[clamp(Math.round(level + dither(x, y) * strip), 0, steps.length - 1)];
}
