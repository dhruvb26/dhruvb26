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
import type { Character, CharacterId, HitPower } from "./types";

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
	/** Knockback multiplier while charging an armoured move. */
	chargeArmour: 0.5,
	/** Speed multiplier while rooted by a charge / while falling. */
	rootedSpeed: 0.15,
	airControl: 0.35,
};

const hit = (damage: number, base: number, scale: number): HitPower => ({ damage, base, scale });

/** Checks the shared fields while keeping each move's own extra numbers visible to the engine. */
const defineCharacter = <T extends Character>(character: T): T => character;

/** MINAR: a heavy tower of wooden blocks. Slow, hard to move, owns the ground around him. */
export const MINAR = defineCharacter({
	id: "minar",
	name: "Minar",
	role: "Heavy block tower",
	weight: 1.35,
	speed: 4.6,
	radius: 0.62,
	/** Hold A longer than this and the tap becomes the hold move. */
	holdAt: 0.22,
	/** Seconds from there to a full charge. */
	chargeTime: 1.1,
	/** Charging roots him to the spot, but he only takes half knockback. */
	rootedWhileCharging: true,
	canUseBInAir: false,
	moves: {
		/** Quick shove in a cone in front of him. */
		tap: {
			button: "A",
			title: "Knock",
			caption: "a block-fist shove for anything in front",
			cooldown: 0.45,
			range: 2.4,
			arcDeg: 110,
			power: hit(8, 7, 9),
		},
		/** Blast all around him. Everything grows from the first value to the second with the charge. */
		hold: {
			button: "A",
			title: "Topple",
			caption: "collapse and blast all around you",
			cooldown: 0.9,
			range: [2.5, 5],
			power: [hit(8, 8, 10), hit(22, 16, 18)],
			shake: [6, 16],
		},
		/** Raise a wall of blocks. Any of his shockwaves launches it. */
		b: {
			button: "B",
			title: "Stack",
			caption: "raise a wall of blocks. hit it to launch it",
			cooldown: 2,
			maxStanding: 2,
			distance: 1.5,
			radius: 0.65,
			life: 7,
			/** Projectiles it can absorb. */
			hp: 3,
			launched: { speed: 15, radius: 0.7, life: 1.4, power: hit(14, 11, 12) },
		},
	},
	moveList: [
		["A tap", "Knock", "block-fist shove in a cone"],
		["A hold", "Topple", "root yourself, charge a blast"],
		["B", "Stack", "raise a wall of blocks"],
		["Combo", "Launch", "hit your own stack"],
	],
});

/** LATTU: a light spinning-top battler. Fast, easy to throw, slippery. */
export const LATTU = defineCharacter({
	id: "lattu",
	name: "Lattu",
	role: "Light spinner",
	weight: 0.85,
	speed: 6.6,
	radius: 0.48,
	holdAt: 0.3,
	/** Ripcord does not charge up: it is ready the moment A counts as held. */
	chargeTime: 0.01,
	rootedWhileCharging: false,
	/** Spin works while falling: that is his recovery (once per fall). */
	canUseBInAir: true,
	moves: {
		/** Fast, light poke: launch a spinning top. */
		tap: {
			button: "A",
			title: "Top",
			caption: "launch a spinning top",
			cooldown: 0.3,
			speed: 16,
			radius: 0.3,
			life: 0.8,
			power: hit(5, 5, 6),
		},
		/** A cord that yanks whoever it hits toward him. */
		hold: {
			button: "A",
			title: "Ripcord",
			caption: "string that yanks rivals in",
			cooldown: 1.2,
			speed: 20,
			radius: 0.35,
			life: 0.38,
			power: hit(4, 13, 5),
		},
		/** 4.5 m dash. Untouchable during it, and it shoves anyone in the way. */
		b: {
			button: "B",
			title: "Spin",
			caption: "dash through, shove, and recover in mid-air",
			cooldown: 1.4,
			speed: 25,
			duration: 0.18,
			reach: 1.2,
			power: hit(6, 8, 8),
			/** Upward kick when used while falling, and how deep he can still use it. */
			airLift: 9,
			airDepth: 5,
		},
	},
	moveList: [
		["A tap", "Top", "launch a spinning top"],
		["A hold", "Ripcord", "string that yanks rivals in"],
		["B", "Spin", "dash through and shove"],
		["Combo", "Recover", "spin in mid-air to climb back"],
	],
});

export const CHARACTERS: Record<CharacterId, Character> = { minar: MINAR, lattu: LATTU };

export const rivalOf = (id: CharacterId): CharacterId => (id === "minar" ? "lattu" : "minar");
