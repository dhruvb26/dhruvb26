import type { Arena } from "../arenas/define";
import type { Hero } from "../heroes/define";
import { PLATFORM, RULES } from "../rules";
import type { Fighter, Input, World } from "../types";
import { percent } from "../vocab";

export const idleInput = (): Input => ({ moveX: 0, moveY: 0, a: false, b: false, special: false });

interface WorldSetup {
	/** Both fighters play the same hero. */
	hero: Hero;
	arena: Arena;
	/** The rival stands still and nobody loses lives. */
	training?: boolean;
	/** Carry the clock over so ambient animation does not jump between matches. */
	time?: number;
	random?: () => number;
	/** Start with full super meters (for trying things out). */
	fullMeters?: boolean;
}

function createFighter(hero: Hero, slot: 0 | 1, special: number): Fighter {
	const spawn = PLATFORM.startMarks[slot];
	return {
		slot,
		hero,
		isBot: slot === 1,
		spawn,
		x: spawn.x,
		y: spawn.y,
		z: 0,
		previous: { x: spawn.x, y: spawn.y, z: 0 },
		vx: 0,
		vy: 0,
		vz: 0,
		knockX: 0,
		knockY: 0,
		faceX: slot === 0 ? 1 : -1,
		faceY: 0,
		dmg: percent(0),
		stocks: RULES.stocks,
		eliminated: false,
		dead: 0,
		stun: 0,
		invuln: RULES.safeAtStart,
		cdA: 0,
		cdB: 0,
		special,
		summoning: 0,
		supers: 0,
		casting: 0,
		charging: false,
		charge: 0,
		dash: null,
		falling: false,
		dropping: false,
		airUsed: false,
		input: idleInput(),
		previousA: false,
		previousB: false,
		previousSpecial: false,
		bot: { attackIn: 1, holdA: 0, strafe: 1, strafeFor: 0, steerX: 0, steerY: 0 },
		walk: 0,
		hitFlash: 0,
		lastMove: null,
	};
}

export function createWorld(setup: WorldSetup): World {
	const special = setup.fullMeters ? 1 : 0;
	return {
		arena: setup.arena,
		time: setup.time ?? 0,
		fighters: [createFighter(setup.hero, 0, special), createFighter(setup.hero, 1, special)],
		shots: [],
		summons: [],
		particles: [],
		texts: [],
		cheers: [],
		freeze: 0,
		shake: 0,
		running: true,
		clock: 0,
		winner: null,
		endTimer: 0,
		training: setup.training ?? false,
		random: setup.random ?? Math.random,
	};
}

export const rival = (world: World, fighter: Fighter): Fighter =>
	world.fighters[fighter.slot === 0 ? 1 : 0];

/** Put a fighter somewhere at rest, without the renderer sweeping them across the screen. */
export function placeFighter(fighter: Fighter, x: number, y: number, z: number): void {
	Object.assign(fighter, { x, y, z, vx: 0, vy: 0, vz: 0, knockX: 0, knockY: 0 });
	fighter.previous = { x, y, z };
}
