/** Animated violet fire over the braziers in the picture, with the glow it throws. */
import { TAU } from "../../engine/math";
import { type Context2D, context2d, createCanvas } from "../canvas";
import { type Frame, stageCorner } from "../frame";
import { dither, hash } from "../noise";
import { STAGE } from "./stage";

export const FLAME_COLORS = {
	/** The two colours the picture's own flames are painted in. */
	painted: [0xc645c8, 0xfcbdec],
	/** Core to edge. */
	heat: ["#fff4fb", "#fcbdec", "#c645c8", "#7d2f9c"],
};

/** Where each fire burns, in image pixels: the middle of the bowl and the flame's height. */
const BRAZIERS = [
	{ x: 26, y: 245, size: 32 },
	{ x: 145, y: 287, size: 32 },
	{ x: 483, y: 31, size: 26 },
];
type Brazier = (typeof BRAZIERS)[number];

const GLOW_RADIUS = 58;

/** Violet light, added over the picture so stone near a fire warms and cools with it. */
const GLOW = (() => {
	const canvas = createCanvas(GLOW_RADIUS * 2, GLOW_RADIUS * 2);
	const context = context2d(canvas);
	const levels = 6;
	for (let y = 0; y < canvas.height; y++) {
		for (let x = 0; x < canvas.width; x++) {
			const outward = Math.hypot(x - GLOW_RADIUS, y - GLOW_RADIUS) / GLOW_RADIUS;
			if (outward >= 1) continue;
			const strength = Math.round((1 - outward) ** 1.6 * levels + dither(x, y)) / levels;
			context.fillStyle = `rgba(140, 45, 150, ${strength * 0.5})`;
			context.fillRect(x, y, 1, 1);
		}
	}
	return canvas;
})();

export function drawBraziers(frame: Frame): void {
	const { context, calm, world } = frame;
	const { left, top } = stageCorner(frame);
	context.save();
	context.beginPath();
	context.rect(left, top, STAGE.width, STAGE.height);
	context.clip();
	for (const brazier of BRAZIERS) {
		const x = left + brazier.x;
		const y = top + brazier.y;
		const flicker = calm ? 0.5 : hash(Math.floor(world.time * 9), brazier.x, 114);
		context.globalCompositeOperation = "lighter";
		context.globalAlpha = 0.5 + flicker * 0.3;
		context.drawImage(GLOW, x - GLOW_RADIUS, y - GLOW_RADIUS - 8);
		context.globalAlpha = 1;
		context.globalCompositeOperation = "source-over";
		drawFlame(context, brazier, x, y, world.time);
	}
	context.restore();
}

function drawFlame(
	context: Context2D,
	{ size, x: seed }: Brazier,
	x: number,
	y: number,
	time: number,
) {
	const { heat } = FLAME_COLORS;
	const frame = Math.floor(time * 10);
	const height = Math.round(size * (0.85 + hash(frame, seed, 111) * 0.3));
	for (let row = 0; row < height; row++) {
		const rise = row / height;
		// Widest a third of the way up, licking from side to side toward the tip.
		const width = size * 0.3 * Math.sqrt(1 - rise) * Math.min(1, 0.6 + rise * 1.5);
		const lean = Math.sin(frame * 0.9 + rise * 4 + seed) * rise * size * 0.14;
		for (let layer = heat.length - 1; layer >= 0; layer--) {
			const inward = heat.length - 1 - layer;
			const span = Math.round(width * 2 * (1 - inward * 0.25) - rise * inward * 3);
			if (span < 1) continue;
			context.fillStyle = heat[layer];
			context.fillRect(Math.round(x + lean - span / 2), y - row, span, 1);
		}
	}
	// Loose sparks above the tip.
	for (let i = 0; i < 6; i++) {
		const life = (time * 0.7 + hash(i, seed, 112)) % 1;
		const drift = Math.sin(life * TAU + i) * 3 + (hash(i, seed, 113) - 0.5) * size * 0.6;
		context.fillStyle = heat[life < 0.5 ? 1 : 2];
		context.fillRect(Math.round(x + drift), Math.round(y - size * (0.7 + life * 1.3)), 1, 1);
	}
}
