/**
 * THE RULES. Every number you would want to tune lives in this file.
 *
 * Units are metres and seconds. Damage is a percentage: it never kills on its own,
 * it only makes the next hit throw you further.
 *
 * Knockback speed (m/s) = (base + scale * damage% / 100) / weight of whoever is hit.
 *
 * The practice room's sliders write to these same objects while the game runs, so a
 * value that feels right in there can be copied straight back here.
 */
import type { Character, HitPower } from "./types";

/** The round fighting platform. Step past `radius` and you fall. */
export const ARENA = {
	radius: 7,
	/** Where each fighter starts (they respawn half as far from the centre). */
	spawns: [
		{ x: -3.5, y: 1.5 },
		{ x: 3.5, y: -1.5 },
	],
	/** Broken stone column: solid cover that stops bodies and projectiles. */
	column: { x: -3.4, y: -0.7, radius: 0.85 },
} as const;

export const RULES = {
	/** Lives per match. */
	stocks: 3,
	gravity: 30,
	/** A faller is out once they are this far below the platform. */
	koDepth: -14,
	/** How quickly a shove wears off. Higher = shorter flights. */
	knockbackDecay: 3.2,
	/** Seconds you cannot be hit after spawning / after respawning. */
	spawnInvulnerable: 1,
	respawnInvulnerable: 2,
	/** Seconds between a ring-out and dropping back in. */
	respawnDelay: 1.1,
	/** Height you drop back in from. */
	respawnHeight: 7,
	/** Pause after the deciding ring-out before the end screen. */
	endDelay: 1.4,
	/** While falling you can still climb back if you are no deeper than this. */
	ledgeForgiveness: 1.3,
	/** Aim assist: how closely you must already face the rival (cosine) for it to lock on. */
	aimAssist: 0.72,
	/** Speed multiplier while falling. */
	airControl: 0.35,
};

const hit = (damage: number, base: number, scale: number): HitPower => ({ damage, base, scale });

/** Checks the shared fields while keeping each move's own extra numbers visible to the engine. */
const defineCharacter = <T extends Character>(character: T): T => character;

/** VYRE: a light spirit-flame duelist. Fast, easy to throw, slippery. */
export const VYRE = defineCharacter({
	name: "Vyre",
	weight: 0.85,
	speed: 6.6,
	radius: 0.48,
	/** Hold A longer than this and the tap becomes the hold move. */
	holdAt: 0.3,
	moves: {
		/** Fast, light poke: an open-palm strike that throws a bolt. */
		tap: {
			button: "A",
			title: "Spirit Bolt",
			caption: "a bolt of spirit flame",
			cooldown: 0.3,
			speed: 16,
			radius: 0.3,
			life: 0.8,
			power: hit(5, 5, 6),
		},
		/** A cord that yanks whoever it hits toward him. */
		hold: {
			button: "A",
			title: "Spirit Cord",
			caption: "yanks rivals in",
			cooldown: 1.2,
			speed: 20,
			radius: 0.35,
			life: 0.38,
			power: hit(4, 13, 5),
		},
		/**
		 * 4.5 m dash. Untouchable during it, and it shoves anyone in the way. It also works while
		 * falling: that is his recovery (once per fall).
		 */
		b: {
			button: "B",
			title: "Flash Step",
			caption: "dash through, works mid-air",
			cooldown: 1.4,
			speed: 25,
			duration: 0.18,
			reach: 1.2,
			power: hit(6, 8, 8),
			/** Upward kick when used while falling, and how deep he can still use it. */
			airLift: 9,
			airDepth: 5,
		},
		/**
		 * The super: plant, then a ghost dragon rushes along a winding path from behind him, through
		 * the rival and off the far edge. The path is marked on the sand for the whole wind-up.
		 */
		special: {
			button: "E",
			title: "Spirit Dragon",
			caption: "ghost dragon sweeps the ring",
			cooldown: 0,
			/** Meter gained per 1% of damage dealt / taken (1 = full). */
			chargeDealt: 0.016,
			chargeTaken: 0.01,
			/** The practice room refills it by itself in this many seconds. */
			practiceRefill: 6,
			/** Warning time before it moves, and how long the caster stays planted after that. */
			windUp: 0.75,
			rooted: 0.3,
			speed: 13,
			/** Distance from the middle of its path that gets you hit (plus your own radius). */
			reach: 1,
			/** Length of the front part that hits. The rest of the body is harmless. */
			bite: 2.5,
			/** How far the path swings to either side. */
			sway: 1.1,
			power: hit(20, 8, 26),
		},
	},
});
