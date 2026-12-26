/** Chooses the sprite cell for a fighter from what the simulation says they are doing. */
import { isHolding, STRIDE } from "../engine/fighters";
import type { Hero } from "../heroes/define";
import type { Fighter } from "../types";
import type { FighterSheet, Pose, Strip, TwoViews, View } from "./sprites";

export const VIEWS: View[] = ["s", "se", "e", "ne", "n", "nw", "w", "sw"];
/** Screen heading in eighths, starting east and turning clockwise -> column of the standing row. */
const STANDING_COLUMN = [2, 1, 0, 7, 6, 5, 4, 3];
const EIGHTH = Math.PI / 4;
/** The frame of `cast` in which the move goes off. */
const RELEASE = 2;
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

/** One frame of a strip, with whatever he holds at that moment. */
export function poseFrom(
	{ holds }: Pick<FighterSheet, "holds">,
	{ row, held }: Strip,
	column: number,
	view: View,
	flip = false,
): Pose {
	const spot = holds && { ...holds[view], ...held?.[column] };
	return { row, column, flip, held: spot && { ...spot, x: flip ? -spot.x : spot.x } };
}

export function choosePose(fighter: Fighter, sheet: FighterSheet, time: number): Pose {
	const { stand, walk, cast, plant, dash } = sheet.poses;
	const screenX = fighter.faceX - fighter.faceY;
	const screenY = fighter.faceX + fighter.faceY;
	const flip = screenX < -0.01;
	const isBack = screenY < -0.35;
	const eighth = (Math.round(Math.atan2(screenY, screenX) / EIGHTH) + 8) % 8;
	const turn = STANDING_COLUMN[eighth];
	const standing = poseFrom(sheet, stand, turn, VIEWS[turn]);
	/** A frame of a pose the hero may not have. */
	const show = (views: TwoViews | undefined, frame: (count: number) => number): Pose => {
		if (!views) return standing;
		const strip = isBack ? views.back : views.front;
		const column = Math.min(strip.count - 1, frame(strip.count));
		return poseFrom(sheet, strip, column, isBack ? "ne" : "se", flip);
	};
	const sway = Math.floor(time * 6) % 2;

	const helpless = fighter.falling || fighter.dropping || fighter.stun > 0 || fighter.hitFlash > 0;
	if (helpless) return standing;

	if (fighter.summoning > 0) {
		const { windUp, plantedAfter } = fighter.hero.moves.special.tune;
		const isGoingDown = windUp + plantedAfter - fighter.summoning < 0.12;
		return show(plant ?? cast, () => (isGoingDown ? 0 : plant ? 1 + sway : 1));
	}
	const isPressing = fighter.charging && fighter.charge > 0.05;
	if (isPressing || fighter.casting > 0) return show(cast, () => (isHolding(fighter) ? sway : 0));
	if (fighter.dash) return show(dash ?? walk, () => (dash ? 0 : 2));

	const move = fighter.lastMove;
	const sinceMove = move ? time - move.at : Number.POSITIVE_INFINITY;
	const isSwing = move?.kind === "tap" || move?.kind === "hold";
	if (cast && isSwing && sinceMove < SWING_TIME) {
		const progress = sinceMove / SWING_TIME;
		return show(cast, (count) => RELEASE + Math.floor(progress * (count - RELEASE)));
	}
	if (isWalking(fighter, time)) {
		return show(walk, (count) => Math.floor(fighter.walk / EIGHTH) % count);
	}
	return standing;
}
