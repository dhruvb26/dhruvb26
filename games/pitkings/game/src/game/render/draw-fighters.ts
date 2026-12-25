import { chargeAmount, isHolding } from "../engine/fighters";
import { aimDirection } from "../engine/hits";
import { clamp } from "../engine/math";
import { toppleRange } from "../engine/moves";
import { CHARACTERS } from "../rules";
import type { Fighter } from "../types";
import { IN_THE_PIT, shadeAt } from "./arena/light";
import { plotLine } from "./canvas";
import {
	contactShadow,
	dot,
	type Frame,
	floorPatch,
	pixelRing,
	smoothFighter,
	toScreen,
} from "./frame";
import { hash } from "./noise";
import { type ColorName, UI_COLORS } from "./palette";
import { choosePose } from "./pose";
import { drawPose, type Pose } from "./sprites";
import { ACROSS, SQUASH } from "./view";

const isOffBoard = (fighter: Fighter) => fighter.dead > 0 || fighter.eliminated;

/** Longest cooldown on each button, so the bars fill at the same rate for everyone. */
const allMoves = Object.values(CHARACTERS).map(({ moves }) => moves);
const LONGEST_COOLDOWN = {
	a: Math.max(...allMoves.flatMap(({ tap, hold }) => [tap.cooldown, hold.cooldown])),
	b: Math.max(...allMoves.map(({ b }) => b.cooldown)),
};

/** Shadow, team ring and charge telegraph: all of it lies under the sprites. */
export function drawGroundMarks(frame: Frame, fighter: Fighter): void {
	if (isOffBoard(fighter) || fighter.falling) return;
	const { arena, world } = frame;
	const position = smoothFighter(frame, fighter);
	const [x, y] = toScreen(frame, position);
	const radius = Math.round(fighter.char.radius * 20 + 8);

	if (isHolding(fighter) && fighter.char.rootedWhileCharging) {
		const charge = chargeAmount(fighter);
		const reach = toppleRange(charge) * ACROSS;
		const crawl = Math.floor(world.time * 20);
		floorPatch(frame, arena.bright, x, y, reach);
		pixelRing(frame, x, y, reach, "g2", 2, (_, i) => ((i >> 2) + crawl) % 3 !== 0);
		// Energy drawn inwards.
		const inward = 1 - ((world.time * 3) % 1);
		const color = charge >= 1 ? "w0" : "v1";
		pixelRing(frame, x, y, reach * inward + 4, color, 1, (_, i) => i % 4 < 2);
	}

	const shrink = clamp(1 - position.z * 0.08, 0.35, 1);
	contactShadow(frame, x - 2, y + 1, radius * shrink);
	if (position.z > 0.1) return;
	const [main, highlight]: [ColorName, ColorName] =
		fighter.slot === 0 ? ["u0", "u1"] : ["w0", "w0"];
	const isBackEdge = (angle: number) => angle > 3.6 && angle < 5.9;
	pixelRing(frame, x, y + 1, radius, "n1", 2);
	pixelRing(frame, x, y, radius, main, 2);
	pixelRing(frame, x, y, radius, highlight, 1, isBackEdge);
}

export function drawFighter(frame: Frame, fighter: Fighter, dashTrail: DashTrail): void {
	if (isOffBoard(fighter)) return;
	const { context, sheets, world } = frame;
	const { time } = world;
	const sheet = sheets[fighter.char.id];
	const position = smoothFighter(frame, fighter);
	const [x, y] = toScreen(frame, position, position.z);
	const pose = choosePose(fighter, sheet, time);

	if (isHolding(fighter) && !fighter.char.rootedWhileCharging) drawAimLine(frame, fighter);
	if (fighter.dash) dashTrail.add(fighter, pose, x, y + 2, time);
	// Untouchable: blink, or with reduced flashes just turn dark.
	const untouchable = fighter.invuln > 0;
	if (untouchable && !frame.calm && Math.floor(time * 12) % 2 === 1) return;

	const flashing = fighter.hitFlash > 0.11 && !frame.calm;
	const inDark = position.z < -1.5 || (untouchable && frame.calm);
	const shade = inDark ? IN_THE_PIT : shadeAt(fighter.x, fighter.y);
	const skin = flashing ? sheet.flash : sheet.lit[shade];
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
	drawPose(context, sheet, skin, pose, x + tremble, y + 2);
	if (fighter.falling) return;
	drawEmbers(frame, fighter, x, y);
	if (!fighter.isBot) drawCooldowns(frame, fighter, x, y);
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

/** Violet embers rise off both fighters, and pour off while a hold is charging. */
function drawEmbers(frame: Frame, fighter: Fighter, x: number, y: number): void {
	const charging = isHolding(fighter);
	const count = charging ? 9 : 3;
	for (let i = 0; i < count; i++) {
		const rate = charging ? 2.4 : 1.3;
		const life = (frame.world.time * rate + hash(i, 77 + fighter.slot)) % 1;
		const spread = (hash(i, 31 + fighter.slot) - 0.5) * 30;
		const drift = Math.round(spread + Math.sin(life * 7 + i) * 2);
		const size = life < 0.45 ? 2 : 1;
		const color = life < 0.3 ? "v2" : life < 0.7 ? "v1" : "v0";
		dot(frame, x + drift, y - 6 - Math.round(life * 44), size, size, color);
	}
}

/** Two short block meters at the player's feet: A, then B. A turns violet while charging. */
function drawCooldowns({ context }: Frame, fighter: Fighter, x: number, y: number): void {
	const blocks = 4;
	const holding = isHolding(fighter);
	const ready = {
		a: 1 - clamp(fighter.cdA / LONGEST_COOLDOWN.a, 0, 1),
		b: 1 - clamp(fighter.cdB / LONGEST_COOLDOWN.b, 0, 1),
	};
	const meters = [
		{ left: x - 14, amount: holding ? chargeAmount(fighter) : ready.a, charging: holding },
		{ left: x + 2, amount: ready.b, charging: false },
	];
	for (const { left, amount, charging } of meters) {
		const filled = Math.floor(blocks * amount + 0.001);
		const lit = filled === blocks ? UI_COLORS.text : UI_COLORS.muted;
		context.fillStyle = UI_COLORS.panel;
		context.fillRect(left - 1, y + 13, blocks * 3 + 1, 4);
		for (let i = 0; i < blocks; i++) {
			context.fillStyle = i >= filled ? UI_COLORS.border : charging ? UI_COLORS.accent : lit;
			context.fillRect(left + i * 3, y + 14, 2, 2);
		}
	}
}

/** Marching dots showing where Ripcord will go. */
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
		dot(frame, px, py, 1, 1, "v1");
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
			const sheet = frame.sheets[ghost.fighter.char.id];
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
					(px, py, index) => dot(frame, px, py, 1, 1, index < 5 ? "w0" : "v2"),
				);
			}
		});
	}
}
