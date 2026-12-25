import { ARENA } from "../rules";
import type { Shot, World } from "../types";
import { circlesOverlap } from "./collision";
import { burst } from "./effects";
import { applyHit } from "./hits";
import { direction } from "./math";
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
			hitsColumn(shot) ||
			hitsRival(world, shot);
		if (!spent) surviving.push(shot);
		else if (shot.kind !== "cord") {
			burst(world, { x: shot.x, y: shot.y, z: 0.8 }, 4, "shot");
		}
	}
	world.shots = surviving;
}

const hitsColumn = (shot: Shot) =>
	circlesOverlap(shot, shot.radius, ARENA.column, ARENA.column.radius);

function hitsRival(world: World, shot: Shot): boolean {
	const target = rival(world, shot.owner);
	if (target.dead > 0 || target.falling) return false;
	if (!circlesOverlap(shot, shot.radius, target, target.char.radius)) return false;
	const speed = Math.hypot(shot.vx, shot.vy) || 1;
	const push =
		shot.kind === "cord"
			? direction(target, shot.owner) // yank toward the thrower
			: { x: shot.vx / speed, y: shot.vy / speed };
	return applyHit(world, target, push, shot.power);
}
