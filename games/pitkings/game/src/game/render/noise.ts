/** Deterministic noise, so the arena looks the same on every bake. */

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
