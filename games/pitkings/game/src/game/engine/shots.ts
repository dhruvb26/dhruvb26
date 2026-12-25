import { ARENA } from "../rules";
import type { Shot, World } from "../types";
import { circlesOverlap } from "./collision";
import { burst } from "./effects";
import { applyHit } from "./hits";
import { direction } from "./math";
import { crumbleStack } from "./stacks";
import { rival } from "./world";

/** Nothing out here can be hit any more. */
const OUT_OF_PLAY = ARENA.radius * 2;

export function updateShots(world: World, dt: number): void {
	const surviving: Shot[] = [];
	for (const shot of world.shots) {
		shot.x += shot.vx * dt;
		shot.y += shot.vy * dt;
		shot.life -= dt;
		const spent =
			shot.life <= 0 ||
			Math.hypot(shot.x, shot.y) > OUT_OF_PLAY ||
			hitsCover(world, shot) ||
			hitsRival(world, shot);
		if (!spent) surviving.push(shot);
		else if (shot.kind !== "ripcord") {
			const kind = shot.kind === "stack" ? "debris" : "shot";
			burst(world, { x: shot.x, y: shot.y, z: 0.8 }, 4, kind);
		}
	}
	world.shots = surviving;
}

/** Launched stacks are heavy enough to plough through cover; everything else stops. */
function hitsCover(world: World, shot: Shot): boolean {
	if (shot.kind === "stack") return false;
	if (circlesOverlap(shot, shot.radius, ARENA.column, ARENA.column.radius)) return true;
	const stack = world.stacks.find((it) => circlesOverlap(shot, shot.radius, it, it.radius));
	if (!stack) return false;
	stack.hitFlash = 0.15;
	stack.hp--;
	if (stack.hp <= 0) crumbleStack(world, stack);
	return true;
}

function hitsRival(world: World, shot: Shot): boolean {
	const target = rival(world, shot.owner);
	if (target.dead > 0 || target.falling) return false;
	if (!circlesOverlap(shot, shot.radius, target, target.char.radius)) return false;
	const speed = Math.hypot(shot.vx, shot.vy) || 1;
	const push =
		shot.kind === "ripcord"
			? direction(target, shot.owner) // yank toward the thrower
			: { x: shot.vx / speed, y: shot.vy / speed };
	return applyHit(world, target, push, shot.power);
}
