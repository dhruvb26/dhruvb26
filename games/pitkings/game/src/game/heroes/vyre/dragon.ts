import { addShake, burst, cheer } from "../../engine/effects";
import { aimDirection, applyHit } from "../../engine/hits";
import { clamp, direction, distance } from "../../engine/math";
import { rival } from "../../engine/world";
import { PLATFORM } from "../../rules";
import type { Fighter, Summon, Vec, World } from "../../types";
import { metres, metresPerSecond, percent, seconds, share } from "../../vocab";
import { defineMove } from "../define";

/** It has left the arena for good this far down its path. */
const PATH_END = PLATFORM.radius * 2 + 3;

/**
 * The super: plant, then a ghost dragon rushes along a winding path from behind him, through the
 * rival and off the far edge. The path is marked on the sand for the whole wind-up.
 */
export const dragon = defineMove({
	name: "Spirit Dragon",
	caption: "Calls a ghost dragon that sweeps across the whole ring.",
	input: { button: "special", held: false },
	tune: {
		/** The meter is what holds it back. */
		cooldown: seconds(0),
		/** Time to read the marked path and walk out of it. */
		windUp: seconds(0.75),
		/** He stays rooted a little longer, so calling it next to the rival is a risk. */
		plantedAfter: seconds(0.3),
		fillsBy: {
			/** About thirteen bolts... */
			dealing: share(0.016),
			/** ...and being thrown around helps too, but less. */
			taking: share(0.01),
		},
		/** Twice his running speed: once it moves you dodge sideways, you do not outrun it. */
		flies: metresPerSecond(13),
		/** It climbs out of the sand this far behind him. */
		risesBehind: metres(2.6),
		/** Straight until it has passed him, then it starts to wind. */
		straightFor: metres(1.5),
		/** How far the path swings to either side: wide enough that one step is not enough. */
		sways: metres(1.1),
		/** It crosses its own middle line where the rival stood, within these limits. */
		crossesAt: { nearest: metres(3.5), furthest: metres(8) },
		/** Hits whoever is this close to the middle of its path (plus their own size)... */
		reaches: metres(1),
		/** ...but only with its front. The rest of the body is harmless. */
		bites: metres(2.5),
		body: metres(9),
		hit: {
			/** Four bolts' worth. */
			damage: percent(20),
			/** No ring-out against someone fresh; from about 50% a real threat. */
			shove: metresPerSecond(8),
			shovePer100: metresPerSecond(26),
		},
	},
	/** From rim to rim. */
	range: () => metres(PLATFORM.radius * 2),
	perform: summon,
});

/** The dragon itself. `x` and `y` are where its caster stood. */
export interface Dragon extends Summon {
	/** Unit direction of the sweep. */
	aimX: number;
	aimY: number;
	/** Which way the path bends first. */
	bend: 1 | -1;
	/** Metres between the points where the path crosses its own middle line. */
	stride: number;
	/** Seconds since it was called; it sets off once the wind-up is over. */
	age: number;
	/** One dragon hits once. */
	landed: boolean;
}

function summon(world: World, fighter: Fighter): void {
	const { windUp, plantedAfter, crossesAt } = dragon.tune;
	const aim = aimDirection(world, fighter);
	const target = rival(world, fighter);
	fighter.faceX = aim.x;
	fighter.faceY = aim.y;
	fighter.special = 0;
	fighter.summoning = windUp + plantedAfter;
	const called: Dragon = {
		owner: fighter,
		x: fighter.x,
		y: fighter.y,
		aimX: aim.x,
		aimY: aim.y,
		bend: world.random() < 0.5 ? 1 : -1,
		stride: clamp(distance(fighter, target), crossesAt.nearest, crossesAt.furthest),
		age: 0,
		landed: false,
		advance: (dt) => advance(world, called, dt),
	};
	world.summons.push(called);
	burst(world, { x: fighter.x, y: fighter.y, z: 0.2 }, 10, "shot");
}

/** The point `along` metres down the path. 0 is where the caster stood, negative is behind them. */
export function dragonPoint({ x, y, aimX, aimY, bend, stride }: Dragon, along: number): Vec {
	const { sways, straightFor } = dragon.tune;
	const swing = sways * clamp(along / straightFor, 0, 1);
	const side = bend * swing * Math.sin((along / stride) * Math.PI);
	return { x: x + aimX * along - aimY * side, y: y + aimY * along + aimX * side };
}

/** How far along the path the head is. It waits underground during the wind-up. */
export function dragonHead({ age }: Pick<Dragon, "age">): number {
	const { windUp, flies, risesBehind } = dragon.tune;
	return -risesBehind + Math.max(0, age - windUp) * flies;
}

/** One step of its life. Returns false once the tail has left the arena. */
function advance(world: World, it: Dragon, dt: number): boolean {
	const { windUp, risesBehind, body } = dragon.tune;
	const wasWaiting = it.age < windUp;
	it.age += dt;
	if (it.age < windUp) return true;
	if (wasWaiting) {
		addShake(world, 8);
		cheer(world, "ringOut", it.x, it.y);
		burst(world, { ...dragonPoint(it, -risesBehind), z: 0 }, 14, "dust");
	}
	if (!it.landed) it.landed = strike(world, it);
	return dragonHead(it) < PATH_END + body;
}

function strike(world: World, it: Dragon): boolean {
	const target = rival(world, it.owner);
	if (target.dead > 0 || target.falling) return false;
	const { reaches, bites, risesBehind, hit } = dragon.tune;
	const head = dragonHead(it);
	for (let along = head; along > head - bites && along >= -risesBehind; along -= 0.4) {
		const point = dragonPoint(it, along);
		if (distance(point, target) > reaches + target.hero.body.radius) continue;
		// Thrown the way the body is moving here.
		const push = direction(dragonPoint(it, along - 0.1), dragonPoint(it, along + 0.1));
		return applyHit(world, target, push, hit);
	}
	return false;
}
