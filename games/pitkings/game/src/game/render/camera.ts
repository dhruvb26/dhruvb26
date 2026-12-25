/**
 * Decides which part of the arena picture is on screen. Where the picture is larger than the
 * screen the camera follows the fight. It only looks past the picture's top edge, into the dark,
 * when a fighter on the far rim would otherwise lose their head.
 */
import { clamp } from "../engine/math";
import { ARENA } from "../rules";
import type { Fighter, Vec, World } from "../types";
import { STAGE } from "./arena/stage";
import { projectFromCentre, type View } from "./view";

/** How fast the camera catches up, per second. */
const CATCH_UP = 4;
/** The player stays at least this far from the sides of the screen (logical pixels). */
const SIDE_MARGIN = 38;
/** Looking at the ankles would waste half the screen: aim this far above the ground. */
const EYE_HEIGHT = 14;
/** Room a standing fighter needs above their feet, and the status bar's height in CSS pixels. */
const FIGHTER_HEIGHT = 62;
const STATUS_BAR = 52;

export class Camera {
	/** What the camera looks at, in logical pixels from the platform's centre. */
	private focus: Vec = { x: 0, y: 0 };
	/** Rows of darkness shown above the picture. */
	private headroom = 0;
	private following: World["fighters"] | null = null;

	/** Move toward the action and return where the platform's centre is now on screen. */
	update(view: View, world: World, elapsed: number, shake: Vec): Vec {
		const target = lookAt(view, world.fighters);
		const isNewMatch = this.following !== world.fighters;
		const share = isNewMatch ? 1 : 1 - Math.exp(-CATCH_UP * elapsed);
		this.following = world.fighters;
		this.focus.x += (target.x - this.focus.x) * share;
		this.focus.y += (target.y - this.focus.y) * share;
		const headroom = headroomFor(world.fighters, STATUS_BAR * view.perCssPixel);
		this.headroom += (headroom - this.headroom) * share;
		const x = this.focus.x + shake.x;
		const y = this.focus.y + shake.y;
		return {
			x: placeAxis(view.focusX - x, view.focusX, view.clearWidth, STAGE.centreX, STAGE.width, 0),
			y: placeAxis(
				view.focusY - y,
				view.focusY,
				view.height,
				STAGE.centreY,
				STAGE.height,
				this.headroom,
			),
		};
	}
}

/** Midway between the fighters, but never so far that the player leaves the screen. */
function lookAt(view: View, [player, rival]: World["fighters"]): Vec {
	const a = groundPoint(player) ?? groundPoint(rival) ?? { x: 0, y: 0 };
	const b = groundPoint(rival) ?? a;
	const lead = Math.max(0, view.clearWidth / 2 - SIDE_MARGIN);
	const leadDown = view.height * 0.25;
	return {
		x: a.x + clamp((b.x - a.x) / 2, -lead, lead),
		y: a.y + clamp((b.y - a.y) / 2, -leadDown, leadDown) - EYE_HEIGHT,
	};
}

/** How far above the picture the camera must look to fit whoever stands furthest back. */
function headroomFor(fighters: World["fighters"], statusBar: number): number {
	const rows = fighters.map((fighter) => STAGE.centreY + (groundPoint(fighter)?.y ?? 0));
	return Math.max(0, FIGHTER_HEIGHT + statusBar - Math.min(...rows));
}

/** Where a fighter stands on screen. Whoever flies off is only followed as far as the edge. */
function groundPoint({ x, y, dead, eliminated }: Fighter): Vec | null {
	if (dead > 0 || eliminated) return null;
	const inside = Math.min(1, ARENA.radius / (Math.hypot(x, y) || 1));
	const [screenX, screenY] = projectFromCentre(x * inside, y * inside);
	return { x: screenX, y: screenY };
}

/** Keep the picture covering the screen; if it is too small for that, hold it still. */
function placeAxis(
	centre: number,
	focus: number,
	visible: number,
	stageCentre: number,
	stageSize: number,
	headroom: number,
): number {
	if (stageSize < visible) return Math.round(Math.max(focus, stageCentre + headroom));
	return Math.round(clamp(centre, visible - stageSize + stageCentre, stageCentre + headroom));
}
