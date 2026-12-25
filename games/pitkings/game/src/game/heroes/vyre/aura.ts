/** The super meter, shown on Vyre: a ring that fills, flames that grow, a glow when ready. */
import { clamp } from "../../engine/math";
import { dot, type Frame, pixelRing, sheetOf } from "../../render/frame";
import { hash } from "../../render/noise";
import { type ColorName, flamesOf } from "../../render/palette";
import { drawPose, type Pose } from "../../render/sprites";
import { SQUASH } from "../../render/view";
import type { Fighter } from "../../types";

const TURN = Math.PI * 2;
const isReady = (fighter: Fighter) => fighter.special >= 1;

/** On the sand, just outside the team ring: fills clockwise from the back, then runs in circles. */
export function drawChargeRing(frame: Frame, fighter: Fighter, x: number, y: number): void {
	const [dark, middle, bright] = flamesOf(fighter);
	const radius = Math.round(fighter.hero.body.radius * 20 + 8) + 5;
	const filled = (angle: number) => ((angle + TURN * 0.25) % TURN) / TURN < fighter.special;
	pixelRing(frame, x, y + 1, radius, "n1", 3, filled);
	pixelRing(frame, x, y, radius, middle, 2, filled);
	if (!isReady(fighter)) return;
	const crawl = Math.floor(frame.world.time * (frame.calm ? 6 : 18));
	pixelRing(frame, x, y, radius + 3, dark, 2, (_, i) => (((i >> 2) - crawl) % 9) % 3 !== 0);
	pixelRing(frame, x, y, radius, bright, 2, (_, i) => ((((i >> 2) + crawl) % 6) + 6) % 6 < 3);
}

/** Behind the sprite: tongues of flame around the feet, and an outline of light when ready. */
export function drawAura(frame: Frame, fighter: Fighter, pose: Pose, x: number, y: number): void {
	const { special, slot } = fighter;
	const { time } = frame.world;
	const [dark, middle, bright] = flamesOf(fighter);
	const tongues = Math.floor(special * 13);
	for (let i = 0; i < tongues; i++) {
		// Back half of the circle around the feet, so they lick up behind the body.
		const angle = Math.PI * (1 + ((i * 0.618) % 1));
		const flicker = hash(i, Math.floor(time * 11), slot);
		const height = (5 + special * 15) * (0.6 + flicker * 0.7);
		const flameX = x + Math.cos(angle) * 17;
		const flameY = y + 3 + Math.sin(angle) * 17 * SQUASH;
		drawFlame(frame, flameX, flameY, height, 3.6, dark);
		drawFlame(frame, flameX, flameY - 1, height - 3, 2.5, middle);
		drawFlame(frame, flameX, flameY - 1, height * 0.5, 1.3, bright);
	}
	if (!isReady(fighter)) return;

	const sheet = sheetOf(frame, fighter);
	const breath = frame.calm ? 0 : Math.floor(time * 5) % 2;
	const outlines = [
		{ skin: sheet.halo.dark, width: 4 + breath },
		{ skin: sheet.halo.middle, width: 3 + breath },
		{ skin: sheet.halo.bright, width: 1 + breath },
	];
	for (const { skin, width } of outlines) {
		for (let i = 0; i < 8; i++) {
			const angle = (i / 8) * TURN;
			const offsetX = Math.round(Math.cos(angle) * width);
			const offsetY = Math.round(Math.sin(angle) * width);
			drawPose(frame.context, sheet, skin, pose, x + offsetX, y + 2 + offsetY);
		}
	}
}

/** Two small spirits circle whoever has a dragon waiting. `half` picks the far or the near side. */
export function drawSpirits(
	frame: Frame,
	fighter: Fighter,
	x: number,
	y: number,
	half: "far" | "near",
): void {
	if (!isReady(fighter)) return;
	const [dark, middle, bright] = flamesOf(fighter);
	// The dark rim of the whole tail goes down first, so the links do not outline each other.
	for (const rim of [1, 0]) {
		for (const start of [0, Math.PI]) {
			for (let back = 20; back >= 0; back--) {
				const angle = start + frame.world.time * 3.2 - back * 0.08;
				const depth = Math.sin(angle);
				if (depth < 0 !== (half === "far")) continue;
				const centreX = x + Math.cos(angle) * 27;
				const centreY = y - 28 + depth * 10 + Math.cos(angle * 0.5 + start) * 9;
				const size = clamp(5 - Math.floor(back / 4), 1, 5) + rim * 2;
				const color = rim ? dark : back < 2 ? "w0" : back < 8 ? bright : middle;
				blob(frame, centreX, centreY, size, color);
			}
		}
	}
}

/** A dot with its corners cut off. */
function blob(frame: Frame, x: number, y: number, size: number, color: ColorName): void {
	const left = Math.round(x - size / 2);
	const top = Math.round(y - size / 2);
	const cut = size > 5 ? 2 : size > 2 ? 1 : 0;
	dot(frame, left + cut, top, size - cut * 2, size, color);
	dot(frame, left, top + cut, size, size - cut * 2, color);
	if (cut > 1) dot(frame, left + 1, top + 1, size - 2, size - 2, color);
}

/** A teardrop standing on (x, y): widest a quarter of the way up, one pixel at the tip. */
export function drawFlame(
	frame: Frame,
	x: number,
	y: number,
	height: number,
	halfWidth: number,
	color: ColorName,
): void {
	for (let row = 0; row < height; row++) {
		const up = row / height;
		const half = halfWidth * (up < 0.25 ? 0.6 + up * 1.6 : ((1 - up) / 0.75) ** 0.8);
		const width = Math.max(1, Math.round(half * 2));
		dot(frame, x - width / 2, y - row, width, 1, color);
	}
}
