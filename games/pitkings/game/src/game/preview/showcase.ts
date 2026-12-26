/**
 * The character preview's stage: one hero, a dummy that stands still, and nothing at stake. The
 * player can move freely, or ask for a move and watch it being done properly.
 */
import { createWorld, idleInput, placeFighter } from "../engine/world";
import type { Scene } from "../game";
import type { Hero } from "../heroes/define";
import { ARENAS } from "../registry";
import type { Input, MoveKind, World } from "../types";
import { metres, type Percent, percent, seconds } from "../vocab";

export interface ShowcaseOptions {
	speed: number;
	/** Play the chosen move over and over. */
	loops: boolean;
	hasDummy: boolean;
	/** How hurt the dummy is when it is put back: the more, the further it flies. */
	dummyDamage: Percent;
	/** Wait for cooldowns and earn the super, as in a match. */
	hasLimits: boolean;
}

const DEFAULTS: ShowcaseOptions = {
	speed: 1,
	loops: false,
	hasDummy: true,
	dummyDamage: percent(0),
	hasLimits: false,
};

/** How each kind of move is best shown. */
const DEMOS = {
	/** Room to see the needles fan out. */
	tap: { from: metres(4.5), lasts: seconds(1.9) },
	/** Near the end of its reach, so the pull is as long as possible. */
	hold: { from: metres(6), lasts: seconds(2.4) },
	/** Close enough to pass right through. */
	b: { from: metres(2.8), lasts: seconds(2) },
	/** Leaves the dummy room to fly without falling when it is unhurt. */
	special: { from: metres(5), lasts: seconds(4) },
} satisfies Record<MoveKind, { from: number; lasts: number }>;

/** A beat to look at the hero before anything happens. */
const LEAD_IN = seconds(0.5);
/** Held this much longer than it has to be: long enough to see the aim line. */
const HOLD_EXTRA = seconds(0.25);
const PRESS = seconds(0.05);
/** Straight across the screen, in world directions. */
const ACROSS = { x: Math.SQRT1_2, y: -Math.SQRT1_2 };

const isTouched = ({ moveX, moveY, a, b, special }: Input) =>
	moveX !== 0 || moveY !== 0 || a || b || special;

export class Showcase implements Scene {
	readonly camera = "close";
	world: World;
	/** The move being shown, until it has played out or the player takes over. */
	playing: MoveKind | null = null;
	options = DEFAULTS;
	private from: number = DEMOS.tap.from;
	/** The world's clock when the demo began. */
	private startedAt = 0;

	constructor(
		private readonly hero: Hero,
		time: number,
	) {
		this.world = this.setUp(time);
	}

	get speed(): number {
		return this.options.speed;
	}

	configure(options: ShowcaseOptions): void {
		const { hasDummy, dummyDamage } = this.options;
		this.options = options;
		if (options.hasDummy !== hasDummy || options.dummyDamage !== dummyDamage) this.resetDummy();
	}

	/** Everyone back on their marks. */
	reset(): void {
		this.playing = null;
		this.world = this.setUp(this.world.time);
	}

	play(kind: MoveKind): void {
		this.from = DEMOS[kind].from;
		this.reset();
		this.playing = kind;
		this.startedAt = this.world.time;
		this.world.fighters[0].special = kind === "special" ? 1 : 0;
	}

	direct(input: Input): Input {
		if (!this.playing) return input;
		if (isTouched(input)) {
			this.playing = null;
			return input;
		}
		const { input: press, tune } = this.hero.moves[this.playing];
		const since = this.world.time - this.startedAt - LEAD_IN;
		const held = press.held ? tune.windUp + HOLD_EXTRA : PRESS;
		return { ...idleInput(), [press.button]: since >= 0 && since < held };
	}

	settle(): void {
		const [hero, dummy] = this.world.fighters;
		dummy.special = 0;
		// Off the platform: straight back to its mark.
		if (this.options.hasDummy && dummy.dead > 0) this.resetDummy();
		if (this.playing) {
			const isOver = this.world.time - this.startedAt > LEAD_IN + DEMOS[this.playing].lasts;
			if (!isOver) return;
			if (this.options.loops) this.play(this.playing);
			else this.playing = null;
			return;
		}
		if (this.options.hasLimits) return;
		hero.cdA = 0;
		hero.cdB = 0;
		if (this.world.summons.length === 0) hero.special = 1;
	}

	private setUp(time: number): World {
		const world = createWorld({ hero: this.hero, arena: ARENAS[0], training: true, time });
		const [hero] = world.fighters;
		placeFighter(hero, (-ACROSS.x * this.from) / 2, (-ACROSS.y * this.from) / 2, 0);
		Object.assign(hero, { faceX: ACROSS.x, faceY: ACROSS.y, invuln: 0 });
		this.resetDummy(world);
		return world;
	}

	private resetDummy({ fighters: [, dummy] }: World = this.world): void {
		const { hasDummy, dummyDamage } = this.options;
		placeFighter(dummy, (ACROSS.x * this.from) / 2, (ACROSS.y * this.from) / 2, 0);
		Object.assign(dummy, {
			faceX: -ACROSS.x,
			faceY: -ACROSS.y,
			dmg: dummyDamage,
			invuln: 0,
			stun: 0,
			falling: false,
			eliminated: !hasDummy,
			dead: hasDummy ? 0 : Number.POSITIVE_INFINITY,
		});
	}
}
