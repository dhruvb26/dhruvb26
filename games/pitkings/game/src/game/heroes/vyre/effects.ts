/** What Vyre draws around himself: egg, cold air, needles and cord. The dragon has its own files. */

import { isHolding } from "../../engine/fighters";
import { aimDirection } from "../../engine/hits";
import { clamp } from "../../engine/math";
import { plotLine } from "../../render/canvas";
import {
	contactShadow,
	dot,
	type Frame,
	smoothFighter,
	smoothShot,
	toScreen,
} from "../../render/frame";
import { hash } from "../../render/noise";
import { tonesOf } from "../../render/palette";
import { SQUASH } from "../../render/view";
import type { Fighter, Shot } from "../../types";
import type { Hero, HeroEffects } from "../define";
import { cord } from "./cord";
import { DRAGON_PARTS, DragonPainter, loadDragonSheets } from "./dragon-art";
import { drawChargeRing, drawHeldEgg } from "./egg";
import { needles } from "./needles";

export async function loadEffects(outfits: Hero["outfits"]): Promise<HeroEffects> {
	const sheets = await loadDragonSheets(outfits);
	const painter = new DragonPainter(sheets);
	return {
		underfoot: drawChargeRing,
		aiming: drawAimLine,
		behind(frame, fighter, pose, x, y, tremble) {
			if (pose.held?.behind) drawHeldEgg(frame, fighter, pose, x + tremble, y);
		},
		inFront(frame, fighter, pose, x, y, tremble) {
			if (!pose.held?.behind) drawHeldEgg(frame, fighter, pose, x + tremble, y);
			drawColdAir(frame, fighter, x, y);
		},
		shot: drawShot,
		...painter.effects,
		charge: {
			title: "Dragon egg",
			stages: [
				{ name: "Planted", special: 0, supers: 1 },
				{ name: "Dull", special: 0, supers: 0 },
				{ name: "Warming", special: 0.4, supers: 0 },
				{ name: "Glowing", special: 0.85, supers: 0 },
				{ name: "Ready", special: 1, supers: 0 },
			],
		},
		parts: {
			title: "Spirit Dragon",
			items: DRAGON_PARTS.map(({ name, x, y, width, height }) => ({
				name,
				width,
				height,
				draw: (context, slot) =>
					context.drawImage(sheets[slot], x, y, width, height, 0, 0, width, height),
			})),
		},
	};
}

/** Height shots leave him at. */
const FLIGHT_HEIGHT = 0.9;

/** Where a shot is on screen and which way it is travelling there. */
interface Flight {
	x: number;
	y: number;
	aheadX: number;
	aheadY: number;
}

function drawShot(frame: Frame, shot: Shot): void {
	const isNeedle = shot.kind === "needle";
	const height = isNeedle ? needleHeight(shot) : FLIGHT_HEIGHT;
	const [x, y] = toScreen(frame, smoothShot(frame, shot), height);
	const screenVx = shot.vx - shot.vy;
	const screenVy = (shot.vx + shot.vy) * SQUASH;
	const speed = Math.hypot(screenVx, screenVy) || 1;
	const flight = { x, y, aheadX: screenVx / speed, aheadY: screenVy / speed };
	if (isNeedle) drawNeedle(frame, shot, flight);
	else drawCord(frame, shot, flight);
}

/** A rope of freezing mist: a pale twisted core, and vapour that drifts off it. */
function drawCord(frame: Frame, shot: Shot, { x, y, aheadX, aheadY }: Flight): void {
	const { time } = frame.world;
	const [handX, handY] = toScreen(frame, smoothFighter(frame, shot.owner), FLIGHT_HEIGHT);
	const [dark, middle, bright] = tonesOf(shot.owner);
	const { context } = frame;
	context.globalAlpha = 0.55;
	plotLine(handX, handY, x, y, (px, py, index) => {
		if (index % 5) return;
		const size = 4 + Math.floor(hash(index, 9) * 5);
		const drift = Math.sin(index * 0.7 + time * 9) * 3;
		const left = px - size / 2 - aheadX * 3;
		dot(frame, left, py - size / 2 + drift, size, size - 1, index % 2 ? middle : bright);
	});
	context.globalAlpha = 1;
	for (const [phase, color] of [
		[0, middle],
		[Math.PI, "w0"],
	] as const) {
		plotLine(handX, handY, x, y, (px, py, index) => {
			const wave = Math.round(Math.sin(index * 0.3 - time * 30 + phase) * 2);
			dot(frame, px, py + wave - 1, 1, 4, dark);
			dot(frame, px, py + wave, 1, 2, color);
		});
	}
	// A claw of ice at the end of it.
	for (const side of [-1, 0, 1]) {
		const length = side ? 9 : 12;
		for (let out = -3; out < length; out++) {
			const bend = side * (4 - Math.abs(out - 3) * 0.6);
			const px = x + aheadX * out - aheadY * bend;
			const py = y + aheadY * out + aheadX * bend;
			dot(frame, px - 1, py - 1, 4, 4, dark);
		}
	}
	for (const side of [-1, 0, 1]) {
		const length = side ? 8 : 11;
		for (let out = -3; out < length; out++) {
			const bend = side * (4 - Math.abs(out - 3) * 0.6);
			const px = x + aheadX * out - aheadY * bend;
			const py = y + aheadY * out + aheadX * bend;
			dot(frame, px, py, 2, 2, out > length - 4 ? "w0" : bright);
		}
	}
}

/** Level out of the coat, then down to the sand over the last third of the way. */
function needleHeight({ life }: Shot): number {
	const left = clamp(life / needles.tune.fadesAfter, 0, 1);
	return FLIGHT_HEIGHT * clamp(left * 3, 0.12, 1);
}

const NEEDLE_LENGTH = 20;

/** An icicle, point first. Once it is spent it stands in the sand and melts from the top. */
function drawNeedle(frame: Frame, shot: Shot, { x, y, aheadX, aheadY }: Flight): void {
	const [dark, middle, bright] = tonesOf(shot.owner);
	const isStuck = shot.life <= 0;
	const melted = isStuck ? clamp(-shot.life / shot.rests, 0, 1) : 0;
	const length = Math.round((isStuck ? 15 : NEEDLE_LENGTH) * (1 - melted ** 2));
	const [shadowX, shadowY] = toScreen(frame, smoothShot(frame, shot));
	if (isStuck) contactShadow(frame, shadowX, shadowY, 4);
	// Stuck needles lean back the way they came, with their points buried.
	const backX = isStuck ? -aheadX * 0.55 : -aheadX;
	const backY = isStuck ? -0.85 : -aheadY;
	const coats = [
		{ color: dark, extra: 2 },
		{ color: middle, extra: 0 },
	] as const;
	for (const { color, extra } of coats) {
		for (let back = 0; back < length; back++) {
			const from = isStuck ? back + 4 : back;
			const thick = clamp(Math.round(from / 5.5), 1, 3) + extra;
			const px = x + backX * back - thick / 2;
			const py = y + backY * back - thick / 2;
			dot(frame, px, py, thick, thick, color);
		}
	}
	for (let back = 1; back < length - 1; back++) {
		dot(frame, x + backX * back, y + backY * back - 1, 1, 1, back < length * 0.6 ? "w0" : bright);
	}
	if (isStuck) return;
	// A thread of frost behind it.
	for (let back = length + 2; back < length + 20; back += 3) {
		dot(frame, x + backX * back, y + backY * back, 2, 1, back < length + 9 ? bright : middle);
	}
}

/** Snow drifts off him now and then, and pours out of the coat while a move is on its way. */
function drawColdAir(frame: Frame, fighter: Fighter, x: number, y: number): void {
	const gathering = isHolding(fighter) || fighter.casting > 0;
	const [dark, middle, bright] = tonesOf(fighter);
	const count = gathering ? 12 : 3;
	for (let i = 0; i < count; i++) {
		const life = (frame.world.time * (gathering ? 2 : 0.5) + hash(i, 77 + fighter.slot)) % 1;
		const spread = (hash(i, 31 + fighter.slot) - 0.5) * (gathering ? 22 + life * 34 : 34);
		const drift = Math.round(spread + Math.sin(life * 7 + i) * 2);
		const fall = Math.round(life * 34);
		const size = life < 0.6 ? 2 : 1;
		dot(frame, x + drift, y - 40 + fall + size, size, 1, dark);
		dot(frame, x + drift, y - 40 + fall, size, size, life < 0.5 ? bright : middle);
	}
}

/** Marching dots showing where Frost Cord will go. */
function drawAimLine(frame: Frame, fighter: Fighter): void {
	const { flies, fadesAfter } = cord.tune;
	const length = flies * fadesAfter;
	const from = smoothFighter(frame, fighter);
	const aim = aimDirection(frame.world, fighter);
	const [startX, startY] = toScreen(frame, from, FLIGHT_HEIGHT);
	const tip = { x: from.x + aim.x * length, y: from.y + aim.y * length };
	const [endX, endY] = toScreen(frame, tip, FLIGHT_HEIGHT);
	const march = Math.floor(frame.world.time * 30);
	plotLine(startX, startY, endX, endY, (px, py, index) => {
		if ((((index - march) % 6) + 6) % 6 >= 3) return;
		dot(frame, px, py + 1, 1, 1, "n1");
		dot(frame, px, py, 1, 1, tonesOf(fighter)[1]);
	});
}
