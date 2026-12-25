/** A hero's art, one animation at a time, for the sprite viewer. */
import { createWorld } from "../engine/world";
import type { Hero } from "../heroes/define";
import { ARENAS } from "../registry";
import { createCanvas } from "../render/canvas";
import { DashTrail, drawFighter, drawGroundMarks } from "../render/draw-fighters";
import { contactShadow, type Frame } from "../render/frame";
import { SWING_TIME, walkRate } from "../render/pose";
import type { Art } from "../render/renderer";
import { drawPose } from "../render/sprites";
import type { Fighter } from "../types";

export interface Study {
	title: string;
	/** What each frame shows, if it has a name. */
	names?: string[];
	count: number;
	/** Frames per second when it plays, the same as in a match. */
	rate: number;
	/** Logical pixels. */
	width: number;
	height: number;
	draw(context: CanvasRenderingContext2D, options: StudyOptions): void;
}

export interface StudyOptions {
	index: number;
	/** The hero's own colours, or the rival's. */
	slot: 0 | 1;
	/** Keeps flames moving. */
	time: number;
	onSand: boolean;
}

const DIRECTIONS = [
	"South",
	"South east",
	"East",
	"North east",
	"North",
	"North west",
	"West",
	"South west",
];
/** Turns and still pictures are not from the match, so these are just comfortable to look at. */
const TURN_RATE = 2.5;
const BROWSE_RATE = 0.7;

/** Room for the largest aura around the sprite, and where the feet go in it. */
const STAND = { width: 92, height: 108, footX: 46, footY: 86 };

const nothing = createCanvas(1, 1);

export function studiesOf(hero: Hero, art: Art): Study[] {
	const heroArt = art.heroes.get(hero);
	if (!heroArt) return [];
	const { sheets, effects } = heroArt;
	const { frames, windUp } = hero.atlas;
	const swing = (row: number) => (frames[row] - windUp[1]) / SWING_TIME;

	const row = (title: string, at: number, rate: number, names?: string[]): Study => ({
		title,
		names,
		count: frames[at],
		rate,
		...STAND,
		draw(context, { index, slot, time, onSand }) {
			const frame = standFrame(context, art, hero, time, onSand);
			contactShadow(frame, STAND.footX - 2, STAND.footY + 1, 18);
			const pose = { row: at, column: index, flip: false };
			drawPose(context, sheets[slot], sheets[slot].inSun, pose, STAND.footX, STAND.footY + 2);
		},
	});

	const charges = [0, 0.5, 1];
	const charge: Study = {
		title: "Charge",
		names: ["Empty", "Half full", "Ready"],
		count: charges.length,
		rate: BROWSE_RATE,
		...STAND,
		draw(context, { index, slot, time, onSand }) {
			const frame = standFrame(context, art, hero, time, onSand);
			const fighter = frame.world.fighters[slot];
			Object.assign(fighter, { special: charges[index], invuln: 0, faceX: 1, faceY: 1 });
			placeAtCentre(fighter);
			drawGroundMarks(frame, fighter);
			drawFighter(frame, fighter, new DashTrail());
		},
	};

	const { title, items } = effects.parts;
	const width = Math.max(...items.map((part) => part.width)) + 8;
	const height = Math.max(...items.map((part) => part.height)) + 8;
	const parts: Study = {
		title,
		names: items.map((part) => part.name),
		count: items.length,
		rate: BROWSE_RATE,
		width,
		height,
		draw(context, { index, slot, time, onSand }) {
			if (onSand) standFrame(context, art, hero, time, onSand);
			const part = items[index];
			context.save();
			context.translate((width - part.width) >> 1, (height - part.height) >> 1);
			part.draw(context, slot);
			context.restore();
		},
	};

	return [
		row("Standing", 0, TURN_RATE, DIRECTIONS),
		row("Walk, front", 1, walkRate(hero)),
		row("Walk, back", 2, walkRate(hero)),
		row("Attack, front", 3, swing(3)),
		row("Attack, back", 4, swing(4)),
		charge,
		parts,
	];
}

const placeAtCentre = (fighter: Fighter) =>
	Object.assign(fighter, { x: 0, y: 0, previous: { x: 0, y: 0, z: 0 } });

/** A frame with the middle of the platform at the feet, empty or with the sand already in it. */
function standFrame(
	context: CanvasRenderingContext2D,
	art: Art,
	hero: Hero,
	time: number,
	onSand: boolean,
): Frame {
	const { width, height } = context.canvas;
	const frame: Frame = {
		context,
		view: {
			width,
			height,
			zoom: 1,
			clearLeft: 0,
			clearBottom: height,
			deviceWidth: width,
			deviceHeight: height,
			perCssPixel: 1,
			centreX: STAND.footX,
			centreY: STAND.footY,
		},
		world: createWorld({ hero, arena: ARENAS[0], time }),
		// Without sand there is nothing for a shadow to fall on.
		arena: onSand ? art.arena : { ...art.arena, shade: nothing, night: nothing },
		heroes: art.heroes,
		blend: 1,
		calm: false,
	};
	if (onSand) art.arena.drawPlatform(frame);
	return frame;
}
