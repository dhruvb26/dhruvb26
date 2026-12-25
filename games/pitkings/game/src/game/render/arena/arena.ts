/** The arena picture and the relit copies of it, prepared once at start-up. */
import arenaUrl from "../../../assets/arena-pit.png";
import { canvasFrom, context2d, createCanvas, loadImage } from "../canvas";
import { dither } from "../noise";
import { FLAME_COLORS } from "./flames";
import { type Column, loadColumn } from "./props";
import { relit, repaint } from "./relight";
import { STAGE, stageHalfWidth } from "./stage";

/** Beyond the picture there is only darkness. */
export const PIT_COLOR = "#07040d";
const FADE = 32;
/** Shorter at the top, where fighters stand close to the edge of the picture. */
const TOP_FADE = 10;

export interface Arena {
	backdrop: HTMLCanvasElement;
	/** Only the platform and the wall under it, to hide whoever falls behind them. */
	platform: HTMLCanvasElement;
	/** The whole picture relit, all lined up with the backdrop. */
	bright: HTMLCanvasElement;
	shade: HTMLCanvasElement;
	night: HTMLCanvasElement;
	/** Dithers each side of the picture away into the pit, where the screen is larger than it. */
	fades: Record<"top" | "bottom" | "left" | "right", HTMLCanvasElement>;
	column: Column;
}

/** Paint over the still flames in the picture; animated ones burn in their place. */
function withoutFlames(source: HTMLCanvasElement): HTMLCanvasElement {
	const painted = new Set(FLAME_COLORS.painted);
	const behind = [0, 0, 0];
	return repaint(source, (pixel) => {
		const color = (pixel[0] << 16) | (pixel[1] << 8) | pixel[2];
		if (painted.has(color)) pixel.set(behind);
		else for (let i = 0; i < 3; i++) behind[i] = pixel[i];
	});
}

const cutOutPlatform = (source: HTMLCanvasElement) =>
	repaint(source, (pixel, x, y) => {
		const half = y > STAGE.centreY ? STAGE.radiusX : stageHalfWidth(y);
		if (Math.abs(x - STAGE.centreX) > half) pixel[3] = 0;
	});

/** A strip of darkness along one side: `outward` is 0 at its inner edge and 1 at the outer. */
function fadeStrip(width: number, height: number, outward: (x: number, y: number) => number) {
	const strip = createCanvas(width, height);
	const context = context2d(strip);
	context.fillStyle = PIT_COLOR;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			if (outward(x, y) + dither(x, y) > 0.5) context.fillRect(x, y, 1, 1);
		}
	}
	return strip;
}

export async function loadArena(): Promise<Arena> {
	const [picture, column] = await Promise.all([loadImage(arenaUrl), loadColumn()]);
	const backdrop = withoutFlames(canvasFrom(picture));
	const { width, height } = STAGE;
	return {
		backdrop,
		platform: cutOutPlatform(backdrop),
		bright: relit(backdrop, 1.14, 1.1, 1.02),
		shade: relit(backdrop, 0.76, 0.7, 0.8),
		night: relit(backdrop, 0.36, 0.32, 0.5),
		fades: {
			top: fadeStrip(width, TOP_FADE, (_, y) => 1 - y / TOP_FADE),
			bottom: fadeStrip(width, FADE, (_, y) => y / FADE),
			left: fadeStrip(FADE, height, (x) => 1 - x / FADE),
			right: fadeStrip(FADE, height, (x) => x / FADE),
		},
		column,
	};
}
