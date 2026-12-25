/**
 * Damage numbers and the ring-out banner. Unlike the art they are drawn at full screen resolution,
 * in the page's own fonts. Sizes are in CSS pixels.
 */
import { clamp } from "../engine/math";
import type { FloatingText } from "../types";
import type { Context2D } from "./canvas";
import { type Frame, toScreen } from "./frame";
import { TEXT_COLORS } from "./palette";

const HIT_FONT = '700 18px "Geist Mono", ui-monospace, monospace';
const BANNER_FONT = '32px "Geist Pixel", ui-monospace, monospace';

/** Text on a canvas does not trigger font loading by itself. If it fails, the fallback is used. */
export async function loadTextFonts(): Promise<void> {
	await Promise.allSettled([HIT_FONT, BANNER_FONT].map((font) => document.fonts.load(font)));
	await document.fonts.ready;
}

export function drawFloatingText(screen: Context2D, frame: Frame, text: FloatingText): void {
	const { width, height, perCssPixel, zoom } = frame.view;
	const [x, y] = toScreen(frame, text, text.z).map((logical) => logical / perCssPixel);
	const pixelRatio = perCssPixel * zoom;
	screen.save();
	screen.scale(pixelRatio, pixelRatio);
	screen.textAlign = "center";
	screen.textBaseline = "middle";
	screen.globalAlpha = clamp(text.life / 0.12, 0, 1);
	if (text.kind === "hit") drawNumber(screen, text.text, x, y - 14);
	else drawBanner(screen, text.text, x, y, width / perCssPixel, height / perCssPixel);
	screen.restore();
}

/** Light text with a dark outline, so it reads on sand, stone and sky alike. */
function drawOutlined(screen: Context2D, text: string, x: number, y: number, outline: number) {
	screen.lineJoin = "round";
	screen.lineWidth = outline;
	screen.strokeStyle = TEXT_COLORS.outline;
	screen.fillStyle = TEXT_COLORS.fill;
	screen.strokeText(text, x, y);
	screen.fillText(text, x, y);
}

function drawNumber(screen: Context2D, text: string, x: number, y: number): void {
	screen.font = HIT_FONT;
	drawOutlined(screen, text, x, y, 5);
}

function drawBanner(
	screen: Context2D,
	text: string,
	x: number,
	y: number,
	screenWidth: number,
	screenHeight: number,
): void {
	screen.font = BANNER_FONT;
	const half = screen.measureText(text).width / 2 + 16;
	// Keep it on screen, and above the touch controls.
	const middle = clamp(x, half, screenWidth - half);
	drawOutlined(screen, text, middle, clamp(y, 40, screenHeight * 0.7), 8);
}
