/**
 * The golden egg in his arm. It is the super meter: dull at first, brighter as the meter fills,
 * and split by light and pulsing once the dragon inside is ready. After the super his arm is empty.
 */
import { clamp } from "../../engine/math";
import { dot, type Frame, pixelRing } from "../../render/frame";
import { hash } from "../../render/noise";
import type { ColorName } from "../../render/palette";
import type { Pose } from "../../render/sprites";
import type { Fighter } from "../../types";
import { dragon } from "./dragon";

const TURN = Math.PI * 2;
const isReady = ({ special }: Fighter) => special >= 1;

/** He starts the match with an egg. Once planted, the next one takes a while to come back. */
const hasEgg = ({ supers, special }: Fighter) => supers === 0 || special >= dragon.tune.eggBackAt;

/** Width of every row, top to bottom: narrower at the top. */
const ROWS = [3, 5, 7, 7, 9, 9, 11, 11, 11, 11, 11, 9, 7, 5];
const HEIGHT = ROWS.length;
/** Outline, shade, body, shine: from dull to glowing. */
const METALS: ColorName[][] = [
	["n1", "g0", "g1", "g1"],
	["n1", "g1", "g2", "g2"],
	["g0", "g1", "g2", "g3"],
	["g0", "g2", "g3", "w0"],
];
/** Pixels of the cracks, from the top left corner. The first ones show first. */
const CRACKS = [
	[5, 4],
	[4, 5],
	[5, 6],
	[6, 7],
	[5, 8],
	[7, 6],
	[8, 5],
	[3, 6],
	[4, 9],
	[5, 10],
	[7, 8],
	[8, 9],
];

/** An egg standing on (x, y). `lit` runs from 0 to 1; the last `sunk` rows are under the sand. */
export function drawEgg(frame: Frame, x: number, y: number, lit: number, sunk = 0): void {
	const metal = METALS[Math.min(METALS.length - 1, Math.floor(lit * METALS.length))];
	const [outline, shade, body, shine] = metal;
	const shown = HEIGHT - Math.round(sunk);
	const top = Math.round(y) - shown;
	const centre = Math.round(x);
	for (let row = 0; row < shown; row++) {
		const width = ROWS[row];
		const left = centre - (width >> 1);
		const isEnd = row === 0 || row === HEIGHT - 1;
		dot(frame, left, top + row, width, 1, isEnd ? outline : body);
		if (isEnd) continue;
		dot(frame, left, top + row, 1, 1, outline);
		dot(frame, left + width - 1, top + row, 1, 1, outline);
		// Lit from the upper left, like everything else in the arena.
		const shaded = Math.max(1, Math.round((row / HEIGHT) * 4));
		dot(frame, left + width - 1 - shaded, top + row, shaded, 1, shade);
		if (row > 1 && row < 7) dot(frame, left + 2, top + row, row < 5 ? 2 : 1, 1, shine);
	}
	const split = Math.round(clamp((lit - 0.6) / 0.4, 0, 1) * CRACKS.length);
	for (const [crackX, row] of CRACKS.slice(0, split)) {
		if (row < shown) dot(frame, centre - 5 + crackX, top + row, 1, 1, lit >= 1 ? "w0" : "g3");
	}
}

/** Golden light around a point: soft steps, brightest in the middle. */
export function drawGlow(frame: Frame, x: number, y: number, size: number, strength: number): void {
	const { context } = frame;
	for (const [part, alpha] of [
		[1, 0.16],
		[0.72, 0.2],
		[0.45, 0.28],
	]) {
		context.globalAlpha = alpha * strength;
		const half = Math.round(size * part);
		for (let row = -half; row <= half; row++) {
			const width = Math.round(Math.sqrt(half * half - row * row));
			if (width > 0) dot(frame, x - width, y + row, width * 2, 1, part < 0.5 ? "g3" : "g2");
		}
	}
	context.globalAlpha = 1;
}

/** The egg in the crook of his arm, or nothing if he has none. `x` and `y` are his feet. */
export function drawHeldEgg(frame: Frame, fighter: Fighter, pose: Pose, x: number, y: number) {
	const { held } = pose;
	if (!(held && hasEgg(fighter)) || fighter.summoning > 0) return;
	const { special, slot } = fighter;
	const { time } = frame.world;
	const eggX = x + held.x;
	const eggY = y + held.y;
	const middle = eggY - (HEIGHT >> 1);
	const ready = isReady(fighter);
	const beat = frame.calm ? 0.5 : (Math.sin(time * 7) + 1) / 2;
	if (special > 0.3) {
		drawGlow(frame, eggX, middle, 6 + special * 7 + (ready ? beat * 5 : 0), special);
	}
	drawEgg(frame, eggX, eggY, ready ? 0.9 + beat * 0.1 : special * 0.85);
	if (!ready) return;

	// Rays that turn slowly, and sparks that float up.
	for (let i = 0; i < 8; i++) {
		const angle = (i / 8) * TURN + time * 0.8;
		const from = 9 + beat * 2;
		for (let out = from; out < from + (i % 2 ? 3 : 6); out++) {
			dot(frame, eggX + Math.cos(angle) * out, middle + Math.sin(angle) * out, 1, 1, "g3");
		}
	}
	for (let i = 0; i < 5; i++) {
		const life = (time * 0.9 + hash(i, 12 + slot)) % 1;
		const drift = (hash(i, 40 + slot) - 0.5) * 18 + Math.sin(life * 6 + i) * 2;
		const size = life < 0.5 ? 2 : 1;
		dot(frame, eggX + drift, middle - life * 30, size, size, life < 0.4 ? "w0" : "g2");
	}
}

/** On the sand, just outside the team ring: fills clockwise from the back, then runs in circles. */
export function drawChargeRing(frame: Frame, fighter: Fighter, x: number, y: number): void {
	const radius = Math.round(fighter.hero.body.radius * 20 + 8) + 5;
	const filled = (angle: number) => ((angle + TURN * 0.25) % TURN) / TURN < fighter.special;
	pixelRing(frame, x, y + 1, radius, "n1", 3, filled);
	pixelRing(frame, x, y, radius, "g1", 2, filled);
	if (!isReady(fighter)) return;
	const crawl = Math.floor(frame.world.time * (frame.calm ? 6 : 18));
	pixelRing(frame, x, y, radius, "g3", 2, (_, i) => ((((i >> 2) + crawl) % 6) + 6) % 6 < 3);
}
