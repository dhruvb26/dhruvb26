/**
 * Fighter sprite sheets: which pose is where in the picture, and what a fighter holds in it. The
 * picture and its layout are made by tools/heroes/pack.ts from single frames.
 */
import type { Arena } from "../arenas/define";
import type { Hero } from "../heroes/define";
import type { Vec } from "../types";
import { type Context2D, canvasFrom, loadImage, mirrored, repaint } from "./canvas";
import { PALETTE } from "./palette";

/** Eight ways to face, by the points of a compass that lies on the screen: "s" faces the viewer. */
export type View = "s" | "se" | "e" | "ne" | "n" | "nw" | "w" | "sw";

/** One row of the picture. */
export interface Strip {
	row: number;
	count: number;
	/** Where the thing in his arm is in each frame, from the feet, if it could be measured. */
	held?: Held[];
}

/** Drawn once from the front (facing down-right) and once from behind (up-right). */
export interface TwoViews {
	front: Strip;
	back: Strip;
}

interface Poses {
	/** One frame for each view, in the order of `View`. */
	stand: Strip;
	walk: TwoViews;
	/** Two frames of wind-up, the release, and then back to standing. */
	cast?: TwoViews;
	/** Going down on one knee, then two frames that take turns while he stays there. */
	plant?: TwoViews;
	dash?: TwoViews;
}

interface SheetLayout {
	cellWidth: number;
	cellHeight: number;
	/** The point between the feet, inside a cell. */
	footX: number;
	footY: number;
	columns: number;
	poses: Poses;
}

interface Held extends Vec {
	/** His body is in front of it. */
	behind?: boolean;
}

export interface Atlas {
	url: string;
	layout: SheetLayout;
	/** Where the foot of the thing in his arm is, in pixels from his feet, for each view. */
	holds?: Record<View, Held>;
}

/** A whole sheet and its mirror image. */
interface Skin {
	right: HTMLCanvasElement;
	left: HTMLCanvasElement;
}

export interface FighterSheet extends SheetLayout, Pick<Atlas, "holds"> {
	inSun: Skin;
	/** Darkened, for whoever is falling. */
	inPit: Skin;
	/** White-hot, shown for a moment when hit. */
	flash: Skin;
	/** One-colour checkerboard, left behind by a dash. */
	ghost: Skin;
}

/** The player's sheet and the rival's, looked up by fighter slot. */
export type FighterSheets = [FighterSheet, FighterSheet];

/** Which cell of a sheet to show. */
export interface Pose {
	row: number;
	column: number;
	flip: boolean;
	/** What he carries, from his feet and already mirrored. */
	held?: Held;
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

const ghosted = (source: HTMLCanvasElement, tone: string): Skin => {
	const channels = opaque(tone);
	return recolour(source, (pixel, x, y) => {
		if ((x + y) % 2) pixel.set(channels);
		else pixel[3] = 0;
	});
};

const loadSheet = (picture: HTMLCanvasElement, hero: Hero, slot: 0 | 1, light: Arena["light"]) => {
	const { layout, holds } = hero.atlas;
	const { dye, tones } = hero.outfits[slot];
	const base = dye?.(picture) ?? picture;
	return {
		...layout,
		holds,
		inSun: { right: light(base), left: light(mirrored(base)) },
		inPit: tinted(base, 0.4, 0.35, 0.56),
		flash: flashed(base),
		ghost: ghosted(base, PALETTE[tones[1]]),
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
