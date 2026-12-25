/** The super's dragon: where its path runs, and what it hits on the way. */
import { ARENA, VYRE } from "../rules";
import type { Dragon, Fighter, Vec, World } from "../types";
import { addShake, burst, cheer } from "./effects";
import { aimDirection, applyHit } from "./hits";
import { clamp, direction, distance } from "./math";
import { rival } from "./world";

/** It rises out of the ground this far behind the caster. */
export const DRAGON_START = -2.6;
/** Length of the whole body, in metres. */
export const DRAGON_LENGTH = 9;
/** Path distance at which the head has left the arena for good. */
const DRAGON_END = ARENA.radius * 2 + 3;

export function summonDragon(world: World, fighter: Fighter): void {
	const { windUp, rooted } = VYRE.moves.special;
	const aim = aimDirection(world, fighter);
	const target = rival(world, fighter);
	fighter.faceX = aim.x;
	fighter.faceY = aim.y;
	fighter.special = 0;
	fighter.summoning = windUp + rooted;
	world.dragons.push({
		owner: fighter,
		x: fighter.x,
		y: fighter.y,
		aimX: aim.x,
		aimY: aim.y,
		bend: world.random() < 0.5 ? 1 : -1,
		// The path swings out and comes back to cross the rival's spot.
		stride: clamp(distance(fighter, target), 3.5, 8),
		age: 0,
		hit: false,
	});
	burst(world, { x: fighter.x, y: fighter.y, z: 0.2 }, 10, "shot");
}

/** The point `along` metres down the path. 0 is where the caster stood, negative is behind them. */
export function dragonPoint(dragon: Dragon, along: number): Vec {
	const { x, y, aimX, aimY, bend, stride } = dragon;
	// Straight until it has passed the caster, then it eases into the bends.
	const swing = VYRE.moves.special.sway * clamp(along / 1.5, 0, 1);
	const side = bend * swing * Math.sin((along / stride) * Math.PI);
	return { x: x + aimX * along - aimY * side, y: y + aimY * along + aimX * side };
}

/** How far along the path the head is. It waits underground during the wind-up. */
export function dragonHead({ age }: Dragon): number {
	const { windUp, speed } = VYRE.moves.special;
	return DRAGON_START + Math.max(0, age - windUp) * speed;
}

export function updateDragons(world: World, dt: number): void {
	for (const dragon of world.dragons) {
		const { windUp } = VYRE.moves.special;
		const wasWaiting = dragon.age < windUp;
		dragon.age += dt;
		if (dragon.age < windUp) continue;
		if (wasWaiting) {
			addShake(world, 8);
			cheer(world, "ringOut", dragon.x, dragon.y);
			burst(world, { ...dragonPoint(dragon, DRAGON_START), z: 0 }, 14, "dust");
		}
		if (!dragon.hit) dragon.hit = strike(world, dragon);
	}
	world.dragons = world.dragons.filter((it) => dragonHead(it) < DRAGON_END + DRAGON_LENGTH);
}

function strike(world: World, dragon: Dragon): boolean {
	const target = rival(world, dragon.owner);
	if (target.dead > 0 || target.falling) return false;
	const { reach, bite, power } = VYRE.moves.special;
	const head = dragonHead(dragon);
	for (let along = head; along > head - bite && along >= DRAGON_START; along -= 0.4) {
		const point = dragonPoint(dragon, along);
		if (distance(point, target) > reach + target.char.radius) continue;
		// Thrown the way the body is moving here.
		const push = direction(dragonPoint(dragon, along - 0.1), dragonPoint(dragon, along + 0.1));
		return applyHit(world, target, push, power);
	}
	return false;
}
