/**
 * Damage numbers and the ring-out banner. Unlike the art they are drawn at full screen resolution,
 * in the interface's own fonts. Sizes are in CSS pixels.
 */
import { clamp } from "../engine/math";
import type { FloatingText } from "../types";
import type { Context2D } from "./canvas";
import { type Frame, toScreen } from "./frame";
import { UI_COLORS } from "./palette";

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

function drawNumber(screen: Context2D, text: string, x: number, y: number): void {
	screen.font = HIT_FONT;
	screen.lineJoin = "round";
	screen.lineWidth = 5;
	screen.strokeStyle = UI_COLORS.panel;
	screen.fillStyle = UI_COLORS.text;
	screen.strokeText(text, x, y);
	screen.fillText(text, x, y);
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
	const width = Math.ceil(screen.measureText(text).width) + 40;
	const height = 60;
	// Keep it on screen, below the status bar.
	const left = Math.round(clamp(x - width / 2, 12, screenWidth - width - 12));
	const top = Math.round(clamp(y - height / 2, 112, screenHeight - height - 60));
	screen.fillStyle = UI_COLORS.border;
	screen.fillRect(left, top, width, height);
	screen.fillStyle = UI_COLORS.panel;
	screen.fillRect(left + 1, top + 1, width - 2, height - 2);
	screen.fillStyle = UI_COLORS.text;
	screen.fillText(text, left + width / 2, top + height / 2);
}
