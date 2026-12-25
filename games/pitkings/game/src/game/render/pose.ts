/** Chooses the sprite cell for a fighter from what the simulation says they are doing. */
import { isHolding, STRIDE } from "../engine/fighters";
import type { Hero } from "../heroes/define";
import type { Fighter } from "../types";
import type { FighterSheet, Pose } from "./sprites";

const ROW = { stand: 0, walkFront: 1, attackFront: 3 };
/** Screen heading in eighths, starting east and turning clockwise -> column of the standing row. */
const STANDING_COLUMN = [2, 1, 0, 7, 6, 5, 4, 3];
const EIGHTH = Math.PI / 4;
/** Seconds a swing stays on screen. */
export const SWING_TIME = 0.36;
/** How fast the legs move at full speed, in frames per second. */
export const walkRate = ({ body }: Hero) => (body.runs * STRIDE) / EIGHTH;
/** The walk cycle lingers this long after stopping, so the sprite never flickers between
 * walking and standing when speed hovers around the threshold. */
const WALK_LINGER = 0.14;

const lastMoved = new WeakMap<Fighter, number>();

function isWalking(fighter: Fighter, time: number): boolean {
	if (Math.hypot(fighter.vx, fighter.vy) > 0.5) lastMoved.set(fighter, time);
	const sinceMoved = time - (lastMoved.get(fighter) ?? Number.NEGATIVE_INFINITY);
	return sinceMoved < WALK_LINGER && !fighter.falling;
}

export function choosePose(fighter: Fighter, sheet: FighterSheet, time: number): Pose {
	const screenX = fighter.faceX - fighter.faceY;
	const screenY = fighter.faceX + fighter.faceY;
	const flip = screenX < -0.01;
	const back = screenY < -0.35 ? 1 : 0;
	const walkRow = ROW.walkFront + back;
	const attackRow = ROW.attackFront + back;

	const eighth = (Math.round(Math.atan2(screenY, screenX) / EIGHTH) + 8) % 8;
	const standing = { row: ROW.stand, column: STANDING_COLUMN[eighth], flip: false };
	const helpless = fighter.falling || fighter.dropping || fighter.stun > 0 || fighter.hitFlash > 0;
	if (helpless) return standing;

	if (fighter.summoning > 0) {
		// Gather strength through the wind-up, then hold the open palm out while the super goes off.
		const hasStruck = fighter.summoning <= fighter.hero.moves.special.tune.plantedAfter;
		const column = hasStruck ? sheet.windUp[1] + 1 : sheet.windUp[Math.floor(time * 6) % 2];
		return { row: attackRow, column, flip };
	}
	if (fighter.charging && fighter.charge > 0.05) {
		const sway = isHolding(fighter) ? Math.floor(time * 6) % 2 : 0;
		return { row: attackRow, column: sheet.windUp[sway], flip };
	}
	if (fighter.dash) return { row: walkRow, column: 2, flip };

	const move = fighter.lastMove;
	const sinceMove = move ? time - move.at : Number.POSITIVE_INFINITY;
	const isSwing = move?.kind === "tap" || move?.kind === "hold";
	if (move && isSwing && sinceMove < SWING_TIME) {
		// The bolt is already out, so a tap shows one wind-up frame; a hold has shown them all.
		const first = sheet.windUp[1] + (move.kind === "hold" ? 1 : 0);
		const frames = sheet.frames[attackRow];
		const frame = first + Math.floor((sinceMove / SWING_TIME) * (frames - first));
		return { row: attackRow, column: Math.min(frames - 1, frame), flip };
	}
	if (isWalking(fighter, time)) {
		return {
			row: walkRow,
			column: Math.floor(fighter.walk / EIGHTH) % sheet.frames[walkRow],
			flip,
		};
	}
	return standing;
}
