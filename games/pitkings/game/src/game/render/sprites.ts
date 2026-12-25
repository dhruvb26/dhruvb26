/**
 * Fighter sprite sheets, made with PixelLab and cut to a fixed palette.
 *
 * Rows: 0 standing in 8 directions (S, SE, E, NE, N, NW, W, SW), 1 walk front, 2 walk back,
 * 3 attack front, 4 attack back. "Front" faces down-right and "back" up-right; both are mirrored
 * to face left.
 */
import vyreUrl from "../../assets/vyre.png";
import { sunlit } from "./arena/light";
import { type Context2D, canvasFrom, context2d, createCanvas, loadImage, mirrored } from "./canvas";
import { FLAMES, PALETTE } from "./palette";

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

const VYRE: SheetLayout & { url: string } = {
	url: vyreUrl,
	cellWidth: 67,
	cellHeight: 85,
	footX: 27,
	footY: 71,
	columns: 9,
	frames: [8, 8, 8, 9, 7],
	windUp: [2, 3],
};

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

/** In the dark red and green fade faster than blue. */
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

const opaque = (hex: string) => {
	const color = Number.parseInt(hex.slice(1), 16);
	return [color >> 16, (color >> 8) & 255, color & 255, 255];
};

const silhouette = (source: HTMLCanvasElement, flame: string): Skin => {
	const channels = opaque(flame);
	return recolour(source, (pixels, offset) => pixels.set(channels, offset));
};

const ghosted = (source: HTMLCanvasElement, flame: string): Skin => {
	const channels = opaque(flame);
	return recolour(source, (pixels, offset, x, y) => {
		if ((x + y) % 2) pixels.set(channels, offset);
		else pixels[offset + 3] = 0;
	});
};

/**
 * The rival's colours: every blue turns grey. Bright cloth and flames go to white and dark cloth
 * to charcoal; skin stays as it is. `whiten` 0 keeps the original light and shade instead.
 */
export const inRivalColours = (source: HTMLCanvasElement, whiten = 118): HTMLCanvasElement =>
	recolour(source, (pixels, offset) => {
		const [red, green, blue] = pixels.subarray(offset, offset + 3);
		if (blue <= red + 6) return;
		const light = red * 0.25 + green * 0.5 + blue * 0.25;
		const isVivid = blue > 150 && blue - red > 60;
		const grey = isVivid ? whiten + light * (1 - whiten / 268) : light * 0.95;
		pixels.set([grey * 0.98, grey * 0.985, Math.min(255, grey * 1.04 + 3)], offset);
	}).right;

async function loadSheet(slot: 0 | 1): Promise<FighterSheet> {
	const { url, ...layout } = VYRE;
	const picture = canvasFrom(await loadImage(url));
	const base = slot === 0 ? picture : inRivalColours(picture);
	const [dark, middle, bright] = FLAMES[slot].map((name) => PALETTE[name]);
	return {
		...layout,
		inSun: { right: sunlit(base), left: sunlit(mirrored(base)) },
		inPit: tinted(base, 0.4, 0.35, 0.56),
		flash: flashed(base),
		ghost: ghosted(base, middle),
		halo: {
			dark: silhouette(base, dark),
			middle: silhouette(base, middle),
			bright: silhouette(base, bright),
		},
	};
}

let loading: Promise<FighterSheets> | null = null;

/** Loaded once and shared by the match and the settings preview. */
export function loadFighterSheets(): Promise<FighterSheets> {
	loading ??= Promise.all([loadSheet(0), loadSheet(1)]);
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
