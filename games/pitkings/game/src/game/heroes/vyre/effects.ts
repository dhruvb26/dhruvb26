/** What Vyre draws around himself: his aura, embers, bolt and cord. The dragon has its own file. */

import { isHolding } from "../../engine/fighters";
import { aimDirection } from "../../engine/hits";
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
import { flamesOf } from "../../render/palette";
import { SQUASH } from "../../render/view";
import type { Fighter, Shot } from "../../types";
import type { Hero, HeroEffects } from "../define";
import { drawAura, drawChargeRing, drawSpirits } from "./aura";
import { cord } from "./cord";
import { DRAGON_PARTS, DragonPainter, loadDragonSheets } from "./dragon-art";

export async function loadEffects(outfits: Hero["outfits"]): Promise<HeroEffects> {
	const sheets = await loadDragonSheets(outfits);
	const painter = new DragonPainter(sheets);
	return {
		underfoot: drawChargeRing,
		aiming: drawAimLine,
		behind(frame, fighter, pose, x, y, tremble) {
			drawSpirits(frame, fighter, x, y, "far");
			drawAura(frame, fighter, pose, x + tremble, y);
		},
		inFront(frame, fighter, x, y) {
			drawSpirits(frame, fighter, x, y, "near");
			drawEmbers(frame, fighter, x, y);
		},
		shot: drawShot,
		...painter.effects,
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

/** Height shots fly at. */
const FLIGHT_HEIGHT = 0.9;

/** Where a shot is on screen and which way it is travelling there. */
interface Flight {
	x: number;
	y: number;
	aheadX: number;
	aheadY: number;
}

function drawShot(frame: Frame, shot: Shot): void {
	const [x, y] = toScreen(frame, smoothShot(frame, shot), FLIGHT_HEIGHT);
	const screenVx = shot.vx - shot.vy;
	const screenVy = (shot.vx + shot.vy) * SQUASH;
	const speed = Math.hypot(screenVx, screenVy) || 1;
	const flight = { x, y, aheadX: screenVx / speed, aheadY: screenVy / speed };
	if (shot.kind === "cord") drawCord(frame, shot, flight);
	else drawBolt(frame, shot, flight);
}

/** A whipping cord of flame from the thrower's hand to a hooked tip. */
function drawCord(frame: Frame, shot: Shot, { x, y, aheadX, aheadY }: Flight): void {
	const [handX, handY] = toScreen(frame, smoothFighter(frame, shot.owner), FLIGHT_HEIGHT);
	const [dark, middle, bright] = flamesOf(shot.owner);
	plotLine(handX, handY, x, y, (px, py, index) => {
		const wave = Math.round(Math.sin(index * 0.35 + frame.world.time * 40));
		dot(frame, px, py + wave + 1, 1, 1, "n1");
		dot(frame, px, py + wave, 1, 1, index % 6 < 2 ? "w0" : middle);
		dot(frame, px, py + wave - 1, 1, 1, dark);
	});
	dot(frame, x - 4, y - 3, 8, 7, "n0");
	dot(frame, x - 3, y - 2, 6, 5, middle);
	dot(frame, x - 1, y - 2, 4, 2, bright);
	dot(frame, x - 1, y, 2, 2, "n0");
	dot(frame, x + aheadX * 6, y + aheadY * 6, 2, 2, "w0");
}

/** A comet of flame: a dark edge, so it reads on sand, around a middle tone and a white core. */
function drawBolt(frame: Frame, shot: Shot, { x, y, aheadX, aheadY }: Flight): void {
	const { time } = frame.world;
	const [shadowX, shadowY] = toScreen(frame, smoothShot(frame, shot));
	contactShadow(frame, shadowX, shadowY, 6);
	const [dark, middle, bright] = flamesOf(shot.owner);
	const layers = [
		{ color: dark, size: 13, length: 30 },
		{ color: middle, size: 10, length: 24 },
		{ color: bright, size: 7, length: 15 },
		{ color: "w0", size: 4, length: 7 },
	] as const;
	for (const { color, size, length } of layers) {
		/** Each layer sits this far inside the outermost one. */
		const rim = (layers[0].size - size) / 2;
		for (let back = length; back >= 0; back -= 0.5) {
			// Round at the front, drawn out to a point behind.
			const radius = size / 2;
			const nose = Math.sqrt(1 - Math.max(0, 1 - (back + 0.6) / radius) ** 2);
			const thickness = Math.max(1, Math.round(size * nose * (1 - back / length) ** 0.7));
			const wave = Math.sin(back * 0.5 - time * 45) * Math.min(3, back * 0.14);
			const px = x - aheadX * (back + rim) - aheadY * wave;
			const py = y - aheadY * (back + rim) + aheadX * wave;
			const half = thickness / 2;
			// Thin across the direction of travel only, or the nose would come out square.
			const width = Math.max(1, Math.abs(aheadY) * thickness);
			const height = Math.max(1, Math.abs(aheadX) * thickness);
			dot(frame, px - width / 2, py - Math.min(half, height / 2), width, Math.round(height), color);
		}
	}
}

/** Flame flakes rise off both fighters, and pour off while something is charging. */
function drawEmbers(frame: Frame, fighter: Fighter, x: number, y: number): void {
	const charging = isHolding(fighter) || fighter.summoning > 0;
	const [dark, middle, bright] = flamesOf(fighter);
	const count = charging ? 9 : 3;
	for (let i = 0; i < count; i++) {
		const rate = charging ? 2.4 : 1.3;
		const life = (frame.world.time * rate + hash(i, 77 + fighter.slot)) % 1;
		const spread = (hash(i, 31 + fighter.slot) - 0.5) * 30;
		const drift = Math.round(spread + Math.sin(life * 7 + i) * 2);
		const size = life < 0.45 ? 2 : 1;
		const color = life < 0.3 ? bright : life < 0.7 ? middle : dark;
		if (size > 1) dot(frame, x + drift - 1, y - 5 - Math.round(life * 44), 4, 2, dark);
		dot(frame, x + drift, y - 6 - Math.round(life * 44), size, size, color);
	}
}

/** Marching dots showing where Spirit Cord will go. */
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
		dot(frame, px, py, 1, 1, flamesOf(fighter)[1]);
	});
}
