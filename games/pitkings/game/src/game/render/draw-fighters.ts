import { isHolding } from "../engine/fighters";
import { aimDirection } from "../engine/hits";
import { clamp } from "../engine/math";
import type { Fighter } from "../types";
import { plotLine } from "./canvas";
import { drawAura, drawChargeRing, drawSpirits } from "./draw-aura";
import { contactShadow, dot, type Frame, pixelRing, smoothFighter, toScreen } from "./frame";
import { hash } from "./noise";
import { type ColorName, FLAMES } from "./palette";
import { choosePose } from "./pose";
import { drawPose, type Pose } from "./sprites";
import { SQUASH } from "./view";

const isOffBoard = (fighter: Fighter) => fighter.dead > 0 || fighter.eliminated;

/** Shadow and team ring, under the sprites. */
export function drawGroundMarks(frame: Frame, fighter: Fighter): void {
	if (isOffBoard(fighter) || fighter.falling) return;
	const position = smoothFighter(frame, fighter);
	const [x, y] = toScreen(frame, position);
	const radius = Math.round(fighter.char.radius * 20 + 8);

	const shrink = clamp(1 - position.z * 0.08, 0.35, 1);
	contactShadow(frame, x - 2, y + 1, radius * shrink);
	if (position.z > 0.1) return;
	const [main, highlight]: [ColorName, ColorName] =
		fighter.slot === 0 ? ["u0", "u1"] : ["w0", "w0"];
	const isBackEdge = (angle: number) => angle > 3.6 && angle < 5.9;
	drawChargeRing(frame, fighter, x, y);
	pixelRing(frame, x, y + 1, radius, "n1", 2);
	pixelRing(frame, x, y, radius, main, 2);
	pixelRing(frame, x, y, radius, highlight, 1, isBackEdge);
}

export function drawFighter(frame: Frame, fighter: Fighter, dashTrail: DashTrail): void {
	if (isOffBoard(fighter)) return;
	const { context, sheets, world } = frame;
	const { time } = world;
	const sheet = sheets[fighter.slot];
	const position = smoothFighter(frame, fighter);
	const [x, y] = toScreen(frame, position, position.z);
	const pose = choosePose(fighter, sheet, time);

	if (isHolding(fighter)) drawAimLine(frame, fighter);
	if (fighter.dash) dashTrail.add(fighter, pose, x, y + 2, time);
	// Untouchable: blink, or with reduced flashes just turn dark.
	const untouchable = fighter.invuln > 0;
	if (untouchable && !frame.calm && Math.floor(time * 12) % 2 === 1) return;

	const flashing = fighter.hitFlash > 0.11 && !frame.calm;
	const inDark = position.z < -1.5 || (untouchable && frame.calm);
	const lit = inDark ? sheet.inPit : sheet.inSun;
	const skin = flashing ? sheet.flash : lit;
	if (fighter.falling && position.z < -0.4) {
		// Tumble in quarter turns, which keep the pixels square.
		context.save();
		context.translate(x, y - 24);
		context.rotate((Math.floor(time * 7) % 4) * (Math.PI / 2));
		drawPose(context, sheet, skin, pose, 0, 24);
		context.restore();
		return;
	}
	const tremble = fighter.stun > 0 ? (Math.floor(time * 40) % 2 ? 1 : -1) : 0;
	if (!fighter.falling) {
		drawSpirits(frame, fighter, x, y, "far");
		drawAura(frame, fighter, sheet, pose, x + tremble, y);
	}
	drawPose(context, sheet, skin, pose, x + tremble, y + 2);
	if (fighter.falling) return;
	drawSpirits(frame, fighter, x, y, "near");
	drawEmbers(frame, fighter, x, y);
}

/** A small arrow at the side of the screen when the camera cannot fit the rival in. */
export function drawRivalMarker(frame: Frame, rival: Fighter): void {
	if (isOffBoard(rival)) return;
	const { clearWidth } = frame.view;
	const [x, y] = toScreen(frame, smoothFighter(frame, rival));
	const isLeft = x < 0;
	if (!isLeft && x <= clearWidth) return;
	const size = 7;
	for (let step = 0; step < size; step++) {
		const column = isLeft ? 4 + step : clearWidth - 5 - step;
		dot(frame, column, y - 25 - step, 1, step * 2 + 3, "n0");
		dot(frame, column, y - 24 - step, 1, step * 2 + 1, "w0");
	}
}

/** Flame flakes rise off both fighters, and pour off while something is charging. */
function drawEmbers(frame: Frame, fighter: Fighter, x: number, y: number): void {
	const charging = isHolding(fighter) || fighter.summoning > 0;
	const [dark, middle, bright] = FLAMES[fighter.slot];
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
	const length = 7.6;
	const height = 0.9;
	const from = smoothFighter(frame, fighter);
	const aim = aimDirection(frame.world, fighter);
	const [startX, startY] = toScreen(frame, from, height);
	const tip = { x: from.x + aim.x * length, y: from.y + aim.y * length };
	const [endX, endY] = toScreen(frame, tip, height);
	const march = Math.floor(frame.world.time * 30);
	plotLine(startX, startY, endX, endY, (px, py, index) => {
		if ((((index - march) % 6) + 6) % 6 >= 3) return;
		dot(frame, px, py + 1, 1, 1, "n1");
		dot(frame, px, py, 1, 1, FLAMES[fighter.slot][1]);
	});
}

interface Ghost {
	fighter: Fighter;
	pose: Pose;
	x: number;
	y: number;
	at: number;
	/** Unit direction of travel on screen. */
	aheadX: number;
	aheadY: number;
}

/** After-images and speed lines behind a dash. */
export class DashTrail {
	private static readonly LIFE = 0.2;
	private ghosts: Ghost[] = [];

	add(fighter: Fighter, pose: Pose, x: number, y: number, at: number): void {
		if (!fighter.dash) return;
		const screenVx = fighter.dash.vx - fighter.dash.vy;
		const screenVy = (fighter.dash.vx + fighter.dash.vy) * SQUASH;
		const speed = Math.hypot(screenVx, screenVy) || 1;
		const ahead = { aheadX: screenVx / speed, aheadY: screenVy / speed };
		this.ghosts.push({ fighter, pose, x, y, at, ...ahead });
	}

	draw(frame: Frame): void {
		const { time } = frame.world;
		this.ghosts = this.ghosts.filter((ghost) => time - ghost.at <= DashTrail.LIFE);
		this.ghosts.forEach((ghost, i) => {
			const { pose, x, y, aheadX, aheadY } = ghost;
			const sheet = frame.sheets[ghost.fighter.slot];
			if (i % 2 === 0) drawPose(frame.context, sheet, sheet.ghost, pose, x, y);
			const length = 14 * (1 - (time - ghost.at) / DashTrail.LIFE);
			for (let line = 0; line < 2; line++) {
				const startX = x + (hash(i, line, 3) - 0.5) * 14;
				const startY = y - 44 + hash(i, line, 4) * 36;
				plotLine(
					startX,
					startY,
					startX - aheadX * length,
					startY - aheadY * length,
					(px, py, index) =>
						dot(frame, px, py, 1, 1, index < 5 ? "w0" : FLAMES[ghost.fighter.slot][1]),
				);
			}
		});
	}
}
