/**
 * Fighter sprite sheets. Every hero's picture has the same rows.
 *
 * Rows: 0 standing in 8 directions (S, SE, E, NE, N, NW, W, SW), 1 walk front, 2 walk back,
 * 3 attack front, 4 attack back. "Front" faces down-right and "back" up-right; both are mirrored
 * to face left.
 */
import type { Arena } from "../arenas/define";
import type { Hero } from "../heroes/define";
import { type Context2D, canvasFrom, loadImage, mirrored, repaint } from "./canvas";
import { PALETTE } from "./palette";

interface SheetLayout {
	cellWidth: number;
	cellHeight: number;
	/** The point between the feet, inside a cell. */
	footX: number;
	footY: number;
	columns: number;
	/** Frames per row. */
	frames: [number, number, number, number, number];
	/** The two attack frames held while charging. The strike comes right after them. */
	windUp: [number, number];
}

export interface Atlas extends SheetLayout {
	url: string;
}

/** A whole sheet and its mirror image. */
interface Skin {
	right: HTMLCanvasElement;
	left: HTMLCanvasElement;
}

export interface FighterSheet extends SheetLayout {
	inSun: Skin;
	/** Darkened, for whoever is falling. */
	inPit: Skin;
	/** White-hot, shown for a moment when hit. */
	flash: Skin;
	/** Flame-coloured checkerboard, left behind by a dash. */
	ghost: Skin;
	/** One-colour silhouettes in the fighter's three flame tones, for the glow of a full meter. */
	halo: { dark: Skin; middle: Skin; bright: Skin };
}

/** The player's sheet and the rival's, looked up by fighter slot. */
export type FighterSheets = [FighterSheet, FighterSheet];

/** Which cell of a sheet to show. */
export interface Pose {
	row: number;
	column: number;
	flip: boolean;
}

/** Repaint the opaque pixels, and mirror the result. */
function recolour(
	source: HTMLCanvasElement,
	paint: (pixel: Uint8ClampedArray, x: number, y: number) => void,
): Skin {
	const right = repaint(source, (pixel, x, y) => {
		if (pixel[3] > 0) paint(pixel, x, y);
	});
	return { right, left: mirrored(right) };
}

/** In the dark red and green fade faster than blue. */
const tinted = (source: HTMLCanvasElement, red: number, green: number, blue: number): Skin =>
	recolour(source, (pixel) => {
		pixel[0] *= red;
		pixel[1] *= green;
		pixel[2] *= blue;
	});

const flashed = (source: HTMLCanvasElement): Skin =>
	recolour(source, (pixel) => {
		if (pixel[0] + pixel[1] + pixel[2] > 140) pixel.set([255, 253, 240]);
	});

const opaque = (hex: string) => {
	const color = Number.parseInt(hex.slice(1), 16);
	return [color >> 16, (color >> 8) & 255, color & 255, 255];
};

const silhouette = (source: HTMLCanvasElement, flame: string): Skin => {
	const channels = opaque(flame);
	return recolour(source, (pixel) => pixel.set(channels));
};

const ghosted = (source: HTMLCanvasElement, flame: string): Skin => {
	const channels = opaque(flame);
	return recolour(source, (pixel, x, y) => {
		if ((x + y) % 2) pixel.set(channels);
		else pixel[3] = 0;
	});
};

const loadSheet = (picture: HTMLCanvasElement, hero: Hero, slot: 0 | 1, light: Arena["light"]) => {
	const { url: _, ...layout } = hero.atlas;
	const { dye, flames } = hero.outfits[slot];
	const base = dye?.(picture) ?? picture;
	const [dark, middle, bright] = flames.map((name) => PALETTE[name]);
	return {
		...layout,
		inSun: { right: light(base), left: light(mirrored(base)) },
		inPit: tinted(base, 0.4, 0.35, 0.56),
		flash: flashed(base),
		ghost: ghosted(base, middle),
		halo: {
			dark: silhouette(base, dark),
			middle: silhouette(base, middle),
			bright: silhouette(base, bright),
		},
	};
};

export async function loadFighterSheets(hero: Hero, light: Arena["light"]): Promise<FighterSheets> {
	const picture = canvasFrom(await loadImage(hero.atlas.url));
	return [loadSheet(picture, hero, 0, light), loadSheet(picture, hero, 1, light)];
}

/** Draw one cell with the fighter's feet at (x, y). */
export function drawPose(
	context: Context2D,
	sheet: FighterSheet,
	skin: Skin,
	{ row, column, flip }: Pose,
	x: number,
	y: number,
): void {
	const { cellWidth, cellHeight, columns, footX, footY } = sheet;
	const sourceColumn = flip ? columns - 1 - column : column;
	context.drawImage(
		flip ? skin.left : skin.right,
		sourceColumn * cellWidth,
		row * cellHeight,
		cellWidth,
		cellHeight,
		x - (flip ? cellWidth - 1 - footX : footX),
		y - footY,
		cellWidth,
		cellHeight,
	);
}
