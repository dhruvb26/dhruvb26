import { ARENA, RULES, VYRE } from "../rules";
import type { Fighter, Input, RivalMode, World } from "../types";

export const idleInput = (): Input => ({ moveX: 0, moveY: 0, a: false, b: false, special: false });

export interface WorldSetup {
	/** The left fighter is a bot too in the demo behind the menus. */
	demo?: boolean;
	practice?: boolean;
	rivalMode?: RivalMode;
	/** Carry the clock over so ambient animation does not jump between matches. */
	time?: number;
	random?: () => number;
	/** Start with full super meters (for trying things out). */
	fullMeters?: boolean;
}

function createFighter(slot: 0 | 1, isBot: boolean, special: number): Fighter {
	const spawn = ARENA.spawns[slot];
	return {
		slot,
		char: VYRE,
		isBot,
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
		dmg: 0,
		stocks: RULES.stocks,
		eliminated: false,
		dead: 0,
		stun: 0,
		invuln: RULES.spawnInvulnerable,
		cdA: 0,
		cdB: 0,
		special,
		summoning: 0,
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
		time: setup.time ?? 0,
		fighters: [createFighter(0, setup.demo ?? false, special), createFighter(1, true, special)],
		shots: [],
		dragons: [],
		particles: [],
		texts: [],
		cheers: [],
		freeze: 0,
		shake: 0,
		running: true,
		clock: 0,
		winner: null,
		endTimer: 0,
		practice: setup.practice ?? false,
		rivalMode: setup.rivalMode ?? "spar",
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

/** Practice room: back to the start mark with no damage. */
export function resetFighter(fighter: Fighter): void {
	placeFighter(fighter, fighter.spawn.x, fighter.spawn.y, 0);
	Object.assign(fighter, { dmg: 0, falling: false, dropping: false, dead: 0, stun: 0, dash: null });
	fighter.summoning = 0;
}
