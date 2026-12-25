/** Shared shapes. The simulation reads and writes these; the renderer only reads them. */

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

export interface HitPower {
	damage: number;
	/** Knockback speed at 0% damage. */
	base: number;
	/** Extra knockback speed per 100% damage. */
	scale: number;
}

export interface MoveInfo {
	button: "A" | "B" | "E";
	title: string;
	caption: string;
	cooldown: number;
}

export interface Character {
	name: string;
	weight: number;
	speed: number;
	radius: number;
	holdAt: number;
	moves: Record<MoveKind, MoveInfo>;
}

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
	hit: boolean;
}

/** What the bot remembers between steps. */
export interface BotMemory {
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
	char: Character;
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
	dmg: number;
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
	/** Seconds left planted on the spot while calling the dragon. */
	summoning: number;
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

export type ShotKind = "bolt" | "cord";

export interface Shot extends Vec {
	kind: ShotKind;
	owner: Fighter;
	previous: Vec;
	vx: number;
	vy: number;
	radius: number;
	life: number;
	power: HitPower;
}

/** The super: a spirit that rushes along a winding path through its caster. See engine/dragon.ts. */
export interface Dragon extends Vec {
	owner: Fighter;
	/** Unit direction of the sweep. `x` and `y` are where the caster stood. */
	aimX: number;
	aimY: number;
	/** Which way the path bends first. */
	bend: 1 | -1;
	/** Metres between the points where the path crosses its own middle line. */
	stride: number;
	/** Seconds since it was called; it sets off once the wind-up is over. */
	age: number;
	hit: boolean;
}

export type ParticleKind = "impact" | "hit" | "shot" | "dust";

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

export type RivalMode = "still" | "spar";

export interface World {
	/** Seconds, always advancing (also during hit-freeze and behind menus). */
	time: number;
	fighters: [Fighter, Fighter];
	shots: Shot[];
	dragons: Dragon[];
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
	/** Practice room: nobody loses lives. */
	practice: boolean;
	rivalMode: RivalMode;
	/** Swappable so the simulation can be replayed with a seed. */
	random: () => number;
}
