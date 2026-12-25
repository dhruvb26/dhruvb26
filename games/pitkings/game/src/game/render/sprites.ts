/**
 * Fighter sprite sheets, made with PixelLab and cut to a fixed palette.
 *
 * Rows: 0 standing in 8 directions (S, SE, E, NE, N, NW, W, SW), 1 walk front, 2 walk back,
 * 3 attack front, 4 attack back. "Front" faces down-right and "back" up-right; both are mirrored
 * to face left.
 */
import lattuUrl from "../../assets/lattu.png";
import minarUrl from "../../assets/minar.png";
import type { CharacterId } from "../types";
import type { Shade } from "./arena/light";
import { type Context2D, canvasFrom, context2d, createCanvas, loadImage, mirrored } from "./canvas";

interface SheetLayout {
	cellWidth: number;
	cellHeight: number;
	/** The point between the feet, inside a cell. */
	footX: number;
	footY: number;
	columns: number;
	/** Frames per row. */
	frames: [number, number, number, number, number];
	/** The two attack frames held while charging. */
	windUp: [number, number];
}

const LAYOUTS: Record<CharacterId, SheetLayout & { url: string }> = {
	minar: {
		url: minarUrl,
		cellWidth: 68,
		cellHeight: 72,
		footX: 32,
		footY: 62,
		columns: 9,
		frames: [8, 8, 8, 9, 9],
		windUp: [3, 4],
	},
	lattu: {
		url: lattuUrl,
		cellWidth: 74,
		cellHeight: 68,
		footX: 33,
		footY: 62,
		columns: 9,
		frames: [8, 8, 8, 9, 9],
		windUp: [2, 3],
	},
};

/** A whole sheet and its mirror image. */
interface Skin {
	right: HTMLCanvasElement;
	left: HTMLCanvasElement;
}

export interface FighterSheet extends SheetLayout {
	/** One version per light level, brightest first. */
	lit: Record<Shade, Skin>;
	/** White-hot, shown for a moment when hit. */
	flash: Skin;
	/** Violet checkerboard, left behind by a dash. */
	ghost: Skin;
}

export type FighterSheets = Record<CharacterId, FighterSheet>;

/** Which cell of a sheet to show. */
export interface Pose {
	row: number;
	column: number;
	flip: boolean;
}

/** Change opaque pixels in place: `paint` receives the pixel buffer and the pixel's offset. */
function recolour(
	source: HTMLCanvasElement,
	paint: (pixels: Uint8ClampedArray, offset: number, x: number, y: number) => void,
): Skin {
	const canvas = createCanvas(source.width, source.height);
	const context = context2d(canvas);
	context.drawImage(source, 0, 0);
	const image = context.getImageData(0, 0, canvas.width, canvas.height);
	const { data } = image;
	for (let offset = 0; offset < data.length; offset += 4) {
		const index = offset / 4;
		if (data[offset + 3] === 0) continue;
		paint(data, offset, index % canvas.width, Math.floor(index / canvas.width));
	}
	context.putImageData(image, 0, 0);
	return { right: canvas, left: mirrored(canvas) };
}

/** The spotlight is warm; away from it red and green fade faster than blue. */
const tinted = (source: HTMLCanvasElement, red: number, green: number, blue: number): Skin =>
	recolour(source, (pixels, offset) => {
		pixels[offset] *= red;
		pixels[offset + 1] *= green;
		pixels[offset + 2] *= blue;
	});

const flashed = (source: HTMLCanvasElement): Skin =>
	recolour(source, (pixels, offset) => {
		const brightness = pixels[offset] + pixels[offset + 1] + pixels[offset + 2];
		if (brightness > 140) pixels.set([255, 253, 240], offset);
	});

const ghosted = (source: HTMLCanvasElement): Skin =>
	recolour(source, (pixels, offset, x, y) => {
		if ((x + y) % 2) pixels.set([154, 77, 240], offset);
		else pixels[offset + 3] = 0;
	});

async function loadSheet(id: CharacterId): Promise<FighterSheet> {
	const { url, ...layout } = LAYOUTS[id];
	const base = canvasFrom(await loadImage(url));
	return {
		...layout,
		lit: {
			0: tinted(base, 1.08, 1.02, 0.9),
			1: { right: base, left: mirrored(base) },
			2: tinted(base, 0.84, 0.79, 0.9),
			3: tinted(base, 0.68, 0.62, 0.8),
			4: tinted(base, 0.4, 0.35, 0.56),
		},
		flash: flashed(base),
		ghost: ghosted(base),
	};
}

let loading: Promise<FighterSheets> | null = null;

/** Loaded once and shared by the arena and the menu portraits. */
export function loadFighterSheets(): Promise<FighterSheets> {
	loading ??= Promise.all([loadSheet("minar"), loadSheet("lattu")]).then(([minar, lattu]) => ({
		minar,
		lattu,
	}));
	return loading;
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
