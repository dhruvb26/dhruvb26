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
	/** Picture pixels per game pixel, for a fighter drawn finer than the arena. One if left out. */
	detail?: number;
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

/** A whole sheet in one lighting. */
interface Skin {
	right: HTMLCanvasElement;
	/** Its mirror image, kept only where the light makes the two sides differ. */
	left?: HTMLCanvasElement;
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

/** Repaint the pixels that are not clear. */
const recolour = (
	source: HTMLCanvasElement,
	paint: (pixel: Uint8ClampedArray, x: number, y: number) => void,
): Skin => ({
	right: repaint(source, (pixel, x, y) => {
		if (pixel[3] > 0) paint(pixel, x, y);
	}),
});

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

/** The checks are one game pixel wide, however fine the picture is. */
const ghosted = (source: HTMLCanvasElement, tone: string, detail: number): Skin => {
	const channels = opaque(tone);
	return recolour(source, (pixel, x, y) => {
		if ((Math.floor(x / detail) + Math.floor(y / detail)) % 2) pixel.set(channels);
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
		ghost: ghosted(base, PALETTE[tones[1]], layout.detail ?? 1),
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
	const { cellWidth, cellHeight, columns, footX, footY, detail = 1 } = sheet;
	const mirror = flip ? skin.left : undefined;
	const wasSmooth = context.imageSmoothingEnabled;
	// A fine picture is shrunk to the screen's own pixels, which only looks right smoothed.
	context.imageSmoothingEnabled = detail > 1;
	context.imageSmoothingQuality = "high";
	context.save();
	context.translate(x, y);
	if (flip) {
		// Mirror about the column of pixels his feet stand on: either the picture as it is drawn,
		// or by taking the cell from a picture that is already mirrored.
		context.translate(1, 0);
		context.scale(-1, 1);
	}
	if (mirror) {
		context.translate(cellWidth - 2 * footX, 0);
		context.scale(-1, 1);
	}
	context.drawImage(
		mirror ?? skin.right,
		(mirror ? columns - 1 - column : column) * cellWidth * detail,
		row * cellHeight * detail,
		cellWidth * detail,
		cellHeight * detail,
		-footX,
		-footY,
		cellWidth,
		cellHeight,
	);
	context.restore();
	context.imageSmoothingEnabled = wasSmooth;
}
