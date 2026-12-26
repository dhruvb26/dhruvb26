/** Shared shapes. The simulation reads and writes these; the renderer only reads them. */

import type { Arena } from "./arenas/define";
import type { Hero } from "./heroes/define";
import type { Hit, Percent } from "./vocab";

export interface Vec {
	x: number;
	y: number;
}

export interface Position extends Vec {
	/** Height above the platform. Negative = falling into the pit. */
	z: number;
}

/** A is tap-or-hold, B is instant, special needs a full meter. */
export type MoveKind = "tap" | "hold" | "b" | "special";

export type Button = "a" | "b" | "special";

/** One frame of intent, whoever it comes from. Directions are in world space, length 0..1. */
export interface Input {
	moveX: number;
	moveY: number;
	a: boolean;
	b: boolean;
	special: boolean;
}

export interface Dash {
	timeLeft: number;
	vx: number;
	vy: number;
	/** Hits whoever comes this close, once. */
	shovesWithin: number;
	hit: Hit;
	landed: boolean;
}

/** What the bot remembers between steps. */
interface BotMemory {
	/** Seconds until it considers its next attack. */
	attackIn: number;
	/** Seconds it will keep A held. */
	holdA: number;
	strafe: 1 | -1;
	strafeFor: number;
	/** Smoothed heading, so it never snaps between two directions. */
	steerX: number;
	steerY: number;
}

export interface Fighter extends Position {
	slot: 0 | 1;
	hero: Hero;
	isBot: boolean;
	spawn: Vec;
	/** Position one step ago; the renderer blends between the two. */
	previous: Position;

	/** Walking velocity (vz is vertical speed while falling or dropping in). */
	vx: number;
	vy: number;
	vz: number;
	/** Knockback velocity, added on top of walking and decaying on its own. */
	knockX: number;
	knockY: number;
	/** Unit facing. */
	faceX: number;
	faceY: number;

	/** Damage percent. */
	dmg: Percent;
	stocks: number;
	/** Out of lives. Never comes back this match. */
	eliminated: boolean;
	/** Seconds until respawn; above 0 means off the board. */
	dead: number;
	stun: number;
	invuln: number;
	/** Cooldowns for the two buttons. */
	cdA: number;
	cdB: number;
	/** Super meter, 0..1. Exactly 1 means ready. */
	special: number;
	/** Seconds left planted on the spot during a super. */
	summoning: number;
	/** Supers used so far this match. */
	supers: number;
	/** Seconds left of the wind-up of a tap that is on its way, 0 when there is none. */
	casting: number;
	charging: boolean;
	/** Seconds A has been held for the current charge. */
	charge: number;
	dash: Dash | null;
	falling: boolean;
	/** Dropping back in from above after a ring-out. */
	dropping: boolean;
	/** The one mid-air move of this fall has been spent. */
	airUsed: boolean;

	input: Input;
	previousA: boolean;
	previousB: boolean;
	previousSpecial: boolean;
	bot: BotMemory;

	/** Animation hints: walked distance, hit flash countdown, and the move that fired last. */
	walk: number;
	hitFlash: number;
	lastMove: { kind: MoveKind; at: number } | null;
}

export interface Shot extends Vec {
	/** Tells the hero how to draw it. */
	kind: string;
	owner: Fighter;
	previous: Vec;
	vx: number;
	vy: number;
	radius: number;
	/** Below 0 it is spent, and stays stuck in the sand for `rests` seconds more. */
	life: number;
	rests: number;
	/** Drags whoever it hits toward the thrower instead of pushing them away. */
	pulls: boolean;
	hit: Hit;
}

/** What a super leaves on the field. It runs itself; `x` and `y` are where it was called. */
export interface Summon extends Vec {
	owner: Fighter;
	/** One step further. Returns false once it is gone. */
	advance(dt: number): boolean;
}

export type ParticleKind = "impact" | "hit" | "frost" | "gold" | "dust";

export interface Particle extends Position {
	kind: ParticleKind;
	vx: number;
	vy: number;
	vz: number;
	life: number;
	size: number;
}

export interface FloatingText extends Position {
	text: string;
	life: number;
	/** "hit" also shows the impact star; "ringOut" is the big banner. */
	kind: "hit" | "ringOut";
}

/** Something for the crowd to jump up for. It spreads outward from where it happened. */
export interface Cheer extends Vec {
	kind: "hit" | "ringOut";
	age: number;
}

export interface World {
	arena: Arena;
	/** Seconds, always advancing (also during hit-freeze). */
	time: number;
	fighters: [Fighter, Fighter];
	shots: Shot[];
	summons: Summon[];
	particles: Particle[];
	texts: FloatingText[];
	/** What the audience is currently excited about. */
	cheers: Cheer[];
	/** Hit-stop countdown: the fight pauses, effects keep moving. */
	freeze: number;
	shake: number;
	running: boolean;
	/** Seconds this match has lasted. */
	clock: number;
	/** Set at the first elimination, so a late fall cannot flip the result. */
	winner: Fighter | null;
	endTimer: number;
	/** The rival is a dummy: it stands still, and nobody loses lives. */
	training: boolean;
	/** Swappable so the simulation can be replayed with a seed. */
	random: () => number;
}
