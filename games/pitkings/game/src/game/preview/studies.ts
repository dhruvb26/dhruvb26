/** A hero's art, one animation at a time, for the sprite viewer. */
import { createWorld } from "../engine/world";
import type { Hero } from "../heroes/define";
import { ARENAS } from "../registry";
import { createCanvas } from "../render/canvas";
import { DashTrail, drawFighter, drawGroundMarks } from "../render/draw-fighters";
import { contactShadow, type Frame } from "../render/frame";
import { poseFrom, SWING_TIME, VIEWS, walkRate } from "../render/pose";
import type { Art } from "../render/renderer";
import { drawPose, type Strip, type TwoViews, type View } from "../render/sprites";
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
	/** Keeps the effects moving. */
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
/** The three frames after the release take as long as a swing does. */
const SWING_RATE = 3 / SWING_TIME;
const KNEEL_RATE = 6;

/** Room for the glowing egg around the sprite, and where the feet go in it. */
const STAND = { width: 92, height: 108, footX: 46, footY: 86 };

/** Canvas pixels per game pixel in a study, so a fighter drawn finer than the arena shows it. */
export const STUDY_FINENESS = 4;

const nothing = createCanvas(1, 1);

export function studiesOf(hero: Hero, art: Art): Study[] {
	const heroArt = art.heroes.get(hero);
	if (!heroArt) return [];
	const { sheets, effects } = heroArt;
	const { stand, walk, cast, plant, dash } = hero.atlas.layout.poses;

	const strip = (title: string, from: Strip, rate: number, view?: View): Study => ({
		title,
		names: view ? undefined : DIRECTIONS,
		count: from.count,
		rate,
		...STAND,
		draw(context, { index, slot, time, onSand }) {
			const frame = standFrame(context, art, hero, time, onSand);
			contactShadow(frame, STAND.footX - 2, STAND.footY + 1, 18);
			const pose = poseFrom(sheets[slot], from, index, view ?? VIEWS[index]);
			drawPose(context, sheets[slot], sheets[slot].inSun, pose, STAND.footX, STAND.footY + 2);
		},
	});
	const bothViews = (title: string, views: TwoViews | undefined, rate: number): Study[] =>
		views
			? [
					strip(`${title}, front`, views.front, rate, "se"),
					strip(`${title}, back`, views.back, rate, "ne"),
				]
			: [];

	const { stages } = effects.charge;
	const charge: Study = {
		title: effects.charge.title,
		names: stages.map(({ name }) => name),
		count: stages.length,
		rate: BROWSE_RATE,
		...STAND,
		draw(context, { index, slot, time, onSand }) {
			const frame = standFrame(context, art, hero, time, onSand);
			const fighter = frame.world.fighters[slot];
			const { special, supers } = stages[index];
			Object.assign(fighter, { special, supers, invuln: 0, faceX: 1, faceY: 1 });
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
		strip("Standing", stand, TURN_RATE),
		...bothViews("Walk", walk, walkRate(hero)),
		...bothViews("Cast", cast, SWING_RATE),
		...bothViews("Kneel", plant, KNEEL_RATE),
		...bothViews("Dash", dash, BROWSE_RATE),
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
	const fine = context.getTransform().a;
	const [width, height] = [context.canvas.width / fine, context.canvas.height / fine];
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
