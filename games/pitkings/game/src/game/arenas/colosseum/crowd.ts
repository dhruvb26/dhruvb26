/**
 * The audience. Everyone is a small sprite with two idle poses and two with their arms up. A cheer
 * spreads from where it happened, so the stands rise and settle in a wave.
 */
import { canvasFrom, loadImage } from "../../render/canvas";
import type { Frame } from "../../render/frame";
import { hash } from "../../render/noise";
import { projectFromCentre } from "../../render/view";
import type { Cheer } from "../../types";
import crowdUrl from "./crowd.png";
import seats from "./crowd-seats.json";

/** Cells of crowd.png: rows are looks, columns are poses in blocks of view and light. */
const CELL = { width: 15, height: 20 };
const POSES = 4;

interface Spectator {
	/** The top left corner of the sprite, from the platform's centre. */
	x: number;
	y: number;
	sheetX: number;
	sheetY: number;
	/** 0..1: how hard to please, and what keeps neighbours out of step. */
	mood: number;
}

const seated = (list: number[][], seed: number): Spectator[] =>
	list.map(([x, y, look, block], i) => ({
		x: x - 7,
		y: y - CELL.height + 1,
		sheetX: block * POSES * CELL.width,
		sheetY: look * CELL.height,
		mood: hash(i, seed),
	}));

/** How each kind of cheer moves through the stands. */
const REACTIONS = {
	/** A hard hit: the keen half jumps up for a moment. */
	hit: { keen: 0.5, speed: 620, lasts: 0.6, lingers: 0.5, jump: 3 },
	/** A ring-out brings nearly everyone to their feet for a good while. */
	ringOut: { keen: 0.96, speed: 640, lasts: 2, lingers: 1.8, jump: 5 },
} as const;

/** Bounces per second. With reduced flashes the crowd sways instead. */
const BOUNCE = 2.6;
const SWAY = 0.9;

interface Rise {
	pose: number;
	lift: number;
}

class Crowd {
	private readonly stands = { far: seated(seats.far, 91), near: seated(seats.near, 92) };

	constructor(private readonly sheet: HTMLCanvasElement) {}

	draw(frame: Frame, side: "far" | "near"): void {
		const { context, view, world, calm } = frame;
		const { sheet } = this;
		const cheers = world.cheers.map((cheer) => ({ cheer, at: whereFrom(cheer) }));
		for (const spectator of this.stands[side]) {
			const left = view.centreX + spectator.x;
			const top = view.centreY + spectator.y;
			if (left < -CELL.width || left > view.width || top < -CELL.height || top > view.height) {
				continue;
			}
			let rise: Rise | null = null;
			for (const { cheer, at } of cheers) rise = rises(spectator, cheer, at, calm) ?? rise;
			const { pose, lift } = rise ?? idle(spectator, world.time);
			context.drawImage(
				sheet,
				spectator.sheetX + pose * CELL.width,
				spectator.sheetY,
				CELL.width,
				CELL.height,
				left,
				top - lift,
				CELL.width,
				CELL.height,
			);
		}
	}
}

const whereFrom = ({ x, y }: Cheer) => projectFromCentre(x, y);

/** Mostly still, shifting now and then, each in their own time. */
function idle({ mood }: Spectator, time: number): Rise {
	const beat = time * (0.5 + mood * 0.4) + mood * 40;
	return { pose: beat % 3 < 1 ? 1 : 0, lift: 0 };
}

function rises(
	{ x, y, mood }: Spectator,
	{ kind, age }: Cheer,
	[fromX, fromY]: [number, number],
	calm: boolean,
): Rise | null {
	const { keen, speed, lasts, lingers, jump } = REACTIONS[kind];
	if (mood > keen) return null;
	const since = age - Math.hypot(x - fromX, (y - fromY) * 1.4) / speed - mood * 0.15;
	const stamina = lasts + ((mood * 7.3) % 1) * lingers;
	if (since < 0 || since > stamina) return null;
	const beat = since * (calm ? SWAY : BOUNCE) + mood * 2;
	const pose = 2 + (Math.floor(beat) % 2);
	return { pose, lift: calm ? 0 : Math.round(Math.abs(Math.sin(beat * Math.PI)) * jump) };
}

export const loadCrowd = async () => new Crowd(canvasFrom(await loadImage(crowdUrl)));
