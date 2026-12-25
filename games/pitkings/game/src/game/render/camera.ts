/**
 * Decides which part of the arena is on screen. When the whole platform fits, the camera frames it
 * and only drifts a little with the fight. When it does not, the camera follows the fight.
 */
import { clamp } from "../engine/math";
import { ARENA } from "../rules";
import type { Fighter, Vec, World } from "../types";
import { SCENE, STAGE } from "./arena/stage";
import { projectFromCentre, type View } from "./view";

/** How fast the camera catches up, per second. */
const CATCH_UP = 4;
/** How much of the fight's movement the camera copies while the whole platform is on screen. */
const DRIFT = 0.3;
/** The player stays at least this far from the sides of the screen (logical pixels). */
const SIDE_MARGIN = 38;
/** Looking at the ankles would waste half the screen: aim this far above the ground. */
const EYE_HEIGHT = 14;

/** What the camera tries to keep on screen around the platform's centre. */
const FRAMED = {
	left: STAGE.radiusX + 14,
	right: STAGE.radiusX + 14,
	/** Room for a fighter standing on the far rim. */
	top: STAGE.radiusY + 62,
	bottom: STAGE.radiusY + 28,
};

export class Camera {
	/** What the camera looks at, in logical pixels from the platform's centre. */
	private focus: Vec = { x: 0, y: 0 };
	private following: World["fighters"] | null = null;

	/** Move toward the action and return where the platform's centre is now on screen. */
	update(view: View, world: World, elapsed: number, shake: Vec): Vec {
		const target = lookAt(view, world.fighters);
		const isNewMatch = this.following !== world.fighters;
		const share = isNewMatch ? 1 : 1 - Math.exp(-CATCH_UP * elapsed);
		this.following = world.fighters;
		this.focus.x += (target.x - this.focus.x) * share;
		this.focus.y += (target.y - this.focus.y) * share;
		const { clearWidth, clearTop, clearBottom } = view;
		// Spare height goes above the platform, where the stands and the sky are.
		const x = placeAxis(this.focus.x, 0, clearWidth, FRAMED.left, FRAMED.right, 0.5);
		// On upright phones it is lower, or the touch controls would cover the near rim.
		const rest = view.height > view.width ? 0.5 : 0.9;
		const y = placeAxis(this.focus.y, clearTop, clearBottom, FRAMED.top, FRAMED.bottom, rest);
		// On tall screens, leave the spare height to the meadow rather than to an empty sky.
		const highest = Math.max(clearTop + FRAMED.top, SCENE.centreY);
		return { x: Math.round(x + shake.x), y: Math.round(Math.min(y, highest) + shake.y) };
	}
}

/** Midway between the fighters, but never so far that the player leaves the screen. */
function lookAt(view: View, [player, rival]: World["fighters"]): Vec {
	const a = groundPoint(player) ?? groundPoint(rival) ?? { x: 0, y: 0 };
	const b = groundPoint(rival) ?? a;
	const lead = Math.max(0, view.clearWidth / 2 - SIDE_MARGIN);
	const leadDown = (view.clearBottom - view.clearTop) * 0.25;
	return {
		x: a.x + clamp((b.x - a.x) / 2, -lead, lead),
		y: a.y + clamp((b.y - a.y) / 2, -leadDown, leadDown) - EYE_HEIGHT,
	};
}

/** Where a fighter stands on screen. Whoever flies off is only followed as far as the edge. */
function groundPoint({ x, y, dead, eliminated }: Fighter): Vec | null {
	if (dead > 0 || eliminated) return null;
	const inside = Math.min(1, ARENA.radius / (Math.hypot(x, y) || 1));
	const [screenX, screenY] = projectFromCentre(x * inside, y * inside);
	return { x: screenX, y: screenY };
}

/** Where the platform's centre goes between `from` and `to`, with `before` and `after` around it. */
function placeAxis(
	focus: number,
	from: number,
	to: number,
	before: number,
	after: number,
	rest: number,
): number {
	const nearest = from + before;
	const furthest = to - after;
	if (nearest <= furthest) {
		return clamp(nearest + (furthest - nearest) * rest - focus * DRIFT, nearest, furthest);
	}
	return clamp((from + to) / 2 - focus, furthest, nearest);
}
