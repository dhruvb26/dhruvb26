import { isHolding } from "../engine/fighters";
import { clamp } from "../engine/math";
import type { Fighter } from "../types";
import { plotLine } from "./canvas";
import {
	contactShadow,
	dot,
	effectsOf,
	type Frame,
	pixelRing,
	sheetOf,
	smoothFighter,
	toScreen,
} from "./frame";
import { hash } from "./noise";
import { type ColorName, tonesOf } from "./palette";
import { choosePose } from "./pose";
import { drawPose, type Pose } from "./sprites";
import { SQUASH } from "./view";

const isOffBoard = (fighter: Fighter) => fighter.dead > 0 || fighter.eliminated;

/** Shadow and team ring, under the sprites. */
export function drawGroundMarks(frame: Frame, fighter: Fighter): void {
	if (isOffBoard(fighter) || fighter.falling) return;
	const position = smoothFighter(frame, fighter);
	const [x, y] = toScreen(frame, position);
	const radius = Math.round(fighter.hero.body.radius * 20 + 8);

	const shrink = clamp(1 - position.z * 0.08, 0.35, 1);
	contactShadow(frame, x - 2, y + 1, radius * shrink);
	if (position.z > 0.1) return;
	const [main, highlight]: [ColorName, ColorName] =
		fighter.slot === 0 ? ["u0", "u1"] : ["w0", "w0"];
	const isBackEdge = (angle: number) => angle > 3.6 && angle < 5.9;
	effectsOf(frame, fighter).underfoot(frame, fighter, x, y);
	pixelRing(frame, x, y + 1, radius, "n1", 2);
	pixelRing(frame, x, y, radius, main, 2);
	pixelRing(frame, x, y, radius, highlight, 1, isBackEdge);
}

export function drawFighter(frame: Frame, fighter: Fighter, dashTrail: DashTrail): void {
	if (isOffBoard(fighter)) return;
	const { context, world } = frame;
	const { time } = world;
	const sheet = sheetOf(frame, fighter);
	const effects = effectsOf(frame, fighter);
	const position = smoothFighter(frame, fighter);
	const [x, y] = toScreen(frame, position, position.z);
	const pose = choosePose(fighter, sheet, time);

	if (isHolding(fighter)) effects.aiming(frame, fighter);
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
	if (!fighter.falling) effects.behind(frame, fighter, pose, x, y, tremble);
	drawPose(context, sheet, skin, pose, x + tremble, y + 2);
	if (!fighter.falling) effects.inFront(frame, fighter, pose, x, y, tremble);
}

/** A small arrow at the side of the screen when the camera cannot fit the rival in. */
export function drawRivalMarker(frame: Frame, rival: Fighter): void {
	if (isOffBoard(rival)) return;
	const { width, clearLeft } = frame.view;
	const [x, y] = toScreen(frame, smoothFighter(frame, rival));
	const isLeft = x < clearLeft;
	if (!isLeft && x <= width) return;
	const size = 7;
	for (let step = 0; step < size; step++) {
		const column = isLeft ? clearLeft + 4 + step : width - 5 - step;
		dot(frame, column, y - 25 - step, 1, step * 2 + 3, "n0");
		dot(frame, column, y - 24 - step, 1, step * 2 + 1, "w0");
	}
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
			const sheet = sheetOf(frame, ghost.fighter);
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
					(px, py, index) => dot(frame, px, py, 1, 1, index < 5 ? "w0" : tonesOf(ghost.fighter)[1]),
				);
			}
		});
	}
}
