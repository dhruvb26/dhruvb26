import { pullOnto } from "../../engine/collision";
import { addShake, burst, cheer } from "../../engine/effects";
import { aimDirection, applyHit } from "../../engine/hits";
import { clamp, direction, distance, TAU } from "../../engine/math";
import { rival } from "../../engine/world";
import type { Fighter, Summon, Vec, World } from "../../types";
import {
	degrees,
	degreesPerSecond,
	metres,
	metresPerSecond,
	percent,
	seconds,
	share,
} from "../../vocab";
import { defineMove } from "../define";

/**
 * The super: he kneels and presses his golden egg into the sand. A ghost dragon bursts up out of
 * it, breathes a cone of ice-blue flame across the ring and sinks back. The cone is marked on the
 * sand from the moment he kneels.
 */
export const dragon = defineMove({
	name: "Spirit Dragon",
	caption: "Plants his egg in the sand. A ghost dragon rises from it and breathes ice-blue flame.",
	input: { button: "special", held: false },
	tune: {
		/** The meter is what holds it back. */
		cooldown: seconds(0),
		/** Until the first flame. From the middle of the cone you need about half of it to get out. */
		windUp: seconds(1),
		/** For the last part of that the dragon is already on its way up. */
		rises: seconds(0.5),
		/** He stays on his knees a little longer, so planting it next to the rival is a risk. */
		plantedAfter: seconds(0.15),
		fillsBy: {
			/** About thirteen full volleys... */
			dealing: share(0.016),
			/** ...and being thrown around helps too, but less. */
			taking: share(0.01),
		},
		/** Below this the arm is empty: the next egg only shows once it is worth guarding. */
		eggBackAt: share(0.25),
		/** He plants it this far in front of him. */
		plants: metres(1),
		/** From the middle of the cone to either edge. */
		opens: degrees(23),
		/** From the middle of the ring it covers the sand up to the rim. */
		reaches: metres(9),
		/** How fast the flame front runs out: at five metres you have another quarter second. */
		flies: metresPerSecond(20),
		breathes: seconds(1.1),
		/**
		 * The mark and the breath follow the rival, but slowly. Anyone running sideways outpaces it
		 * from any distance; anyone standing just outside the edge gets caught by the sweep.
		 */
		turns: degreesPerSecond(26),
		/** The ghost is harmless while it goes back into the ground. */
		sinks: seconds(0.6),
		hit: {
			/** Four full volleys, once per breath. */
			damage: percent(20),
			/** No ring-out against someone fresh; from about 50% a real threat. */
			shove: metresPerSecond(8),
			shovePer100: metresPerSecond(26),
		},
	},
	range: ({ plants, reaches }) => metres(plants + reaches),
	perform: summon,
});

/** The dragon and its breath. `x` and `y` are where the egg is. */
export interface Dragon extends Summon {
	/** Middle of the cone, in radians. */
	angle: number;
	/** Which way it coils out of the ground. */
	coils: 1 | -1;
	/** Seconds since the egg was planted. */
	age: number;
	/** One breath hits once. */
	landed: boolean;
}

function summon(world: World, fighter: Fighter): void {
	const { windUp, plantedAfter, plants } = dragon.tune;
	const aim = aimDirection(world, fighter);
	fighter.faceX = aim.x;
	fighter.faceY = aim.y;
	fighter.special = 0;
	fighter.summoning = windUp + plantedAfter;
	const egg = { x: fighter.x + aim.x * plants, y: fighter.y + aim.y * plants };
	const { x, y } = pullOnto(world.arena.column, egg, 0.5);
	const called: Dragon = {
		owner: fighter,
		x,
		y,
		angle: Math.atan2(aim.y, aim.x),
		coils: world.random() < 0.5 ? 1 : -1,
		age: 0,
		landed: false,
		advance: (dt) => advance(world, called, dt),
	};
	world.summons.push(called);
}

/** Signed difference between two angles, the short way round. */
const between = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const radians = (angle: number) => (angle / 360) * TAU;

/** Seconds of breath so far: negative before it starts, and past `breathes` once it is over. */
export const breathAge = ({ age }: Pick<Dragon, "age">) => age - dragon.tune.windUp;

/** How far the flame gets at this angle. The column stops it, so you can hide behind that. */
export function flameReach({ arena: { column } }: World, { x, y }: Vec, angle: number): number {
	const { reaches } = dragon.tune;
	const toColumn = { x: column.x - x, y: column.y - y };
	const along = toColumn.x * Math.cos(angle) + toColumn.y * Math.sin(angle);
	const aside = toColumn.y * Math.cos(angle) - toColumn.x * Math.sin(angle);
	if (along < 0 || Math.abs(aside) > column.radius) return reaches;
	return Math.min(reaches, along - Math.sqrt(column.radius ** 2 - aside ** 2));
}

/** Whether a circle at `at` is inside the marked cone, up to `front` metres from the egg. */
export function isInCone(world: World, it: Dragon, at: Vec, radius: number, front: number) {
	const away = distance(it, at);
	if (away <= radius) return true;
	const opens = radians(dragon.tune.opens);
	const aside = between(it.angle, Math.atan2(at.y - it.y, at.x - it.x));
	if (Math.abs(aside) > opens + Math.asin(radius / away)) return false;
	const nearest = it.angle + clamp(aside, -opens, opens);
	return away - radius < Math.min(front, flameReach(world, it, nearest));
}

/** One step of its life. Returns false once it is back in the ground. */
function advance(world: World, it: Dragon, dt: number): boolean {
	const { windUp, rises, breathes, sinks, flies } = dragon.tune;
	const before = it.age;
	it.age += dt;
	const passes = (moment: number) => before < moment && it.age >= moment;
	if (passes(windUp - rises)) {
		addShake(world, 8);
		cheer(world, "ringOut", it.x, it.y);
		burst(world, { x: it.x, y: it.y, z: 0 }, 14, "dust");
		burst(world, { x: it.x, y: it.y, z: 0.3 }, 10, "gold");
	}
	const breath = breathAge(it);
	if (breath < breathes) turnToRival(world, it, dt);
	if (breath >= 0 && breath < breathes && !it.landed) {
		it.landed = scorch(world, it, breath * flies);
	}
	return breath < breathes + sinks;
}

function turnToRival(world: World, it: Dragon, dt: number): void {
	const target = rival(world, it.owner);
	if (target.dead > 0 || target.falling || it.landed) return;
	const most = radians(dragon.tune.turns) * dt;
	const wanted = Math.atan2(target.y - it.y, target.x - it.x);
	it.angle += clamp(between(it.angle, wanted), -most, most);
}

function scorch(world: World, it: Dragon, front: number): boolean {
	const target = rival(world, it.owner);
	if (target.dead > 0 || target.falling) return false;
	if (!isInCone(world, it, target, target.hero.body.radius, front)) return false;
	return applyHit(world, target, direction(it, target), dragon.tune.hit);
}
