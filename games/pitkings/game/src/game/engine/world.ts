import { ARENA, CHARACTERS, RULES } from "../rules";
import type { CharacterId, Fighter, Input, RivalMode, World } from "../types";

export const idleInput = (): Input => ({ moveX: 0, moveY: 0, a: false, b: false });

interface FighterSetup {
	character: CharacterId;
	isBot: boolean;
}

export interface WorldSetup {
	fighters: [FighterSetup, FighterSetup];
	practice?: boolean;
	rivalMode?: RivalMode;
	/** Carry the clock over so ambient animation does not jump between matches. */
	time?: number;
	random?: () => number;
}

function createFighter(slot: 0 | 1, { character, isBot }: FighterSetup): Fighter {
	const spawn = ARENA.spawns[slot];
	return {
		slot,
		char: CHARACTERS[character],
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
		faceX: isBot ? -1 : 1,
		faceY: 0,
		dmg: 0,
		stocks: RULES.stocks,
		eliminated: false,
		dead: 0,
		stun: 0,
		invuln: RULES.spawnInvulnerable,
		cdA: 0,
		cdB: 0,
		charging: false,
		charge: 0,
		dash: null,
		falling: false,
		dropping: false,
		airUsed: false,
		input: idleInput(),
		previousA: false,
		previousB: false,
		bot: { attackIn: 1, holdA: 0, strafe: 1, strafeFor: 0, steerX: 0, steerY: 0 },
		walk: 0,
		hitFlash: 0,
		lastMove: null,
	};
}

export function createWorld(setup: WorldSetup): World {
	return {
		time: setup.time ?? 0,
		fighters: [createFighter(0, setup.fighters[0]), createFighter(1, setup.fighters[1])],
		stacks: [],
		shots: [],
		rings: [],
		particles: [],
		texts: [],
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
}
