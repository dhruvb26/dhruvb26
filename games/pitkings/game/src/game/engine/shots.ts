import { PLATFORM } from "../rules";
import type { Fighter, Shot, World } from "../types";
import { type Hit, type Metres, type MetresPerSecond, metres, type Seconds } from "../vocab";
import { circlesOverlap } from "./collision";
import { burst } from "./effects";
import { aimDirection, applyHit } from "./hits";
import { direction } from "./math";
import { rival } from "./world";

/** Nothing out here can be hit any more. */
const OUT_OF_PLAY = PLATFORM.radius * 2;
/** Shots leave the hand this far in front of whoever throws them. */
const ARM = metres(0.7);

interface ShotTune {
	flies: MetresPerSecond;
	radius: Metres;
	fadesAfter: Seconds;
	hit: Hit;
}

export const reachOf = ({ flies, fadesAfter }: ShotTune) => metres(ARM + flies * fadesAfter);

/** Throw something where the fighter is looking, or at the rival if that is close enough. */
export function throwShot(
	world: World,
	owner: Fighter,
	{ flies, radius, fadesAfter, hit }: ShotTune,
	{ kind, pulls = false }: { kind: string; pulls?: boolean },
): void {
	const aim = aimDirection(world, owner);
	const x = owner.x + aim.x * ARM;
	const y = owner.y + aim.y * ARM;
	world.shots.push({
		kind,
		owner,
		x,
		y,
		previous: { x, y },
		vx: aim.x * flies,
		vy: aim.y * flies,
		radius,
		life: fadesAfter,
		pulls,
		hit,
	});
}

export function updateShots(world: World, dt: number): void {
	const surviving: Shot[] = [];
	for (const shot of world.shots) {
		shot.x += shot.vx * dt;
		shot.y += shot.vy * dt;
		shot.life -= dt;
		const spent =
			shot.life <= 0 ||
			Math.hypot(shot.x, shot.y) > OUT_OF_PLAY ||
			hitsColumn(world, shot) ||
			hitsRival(world, shot);
		if (!spent) surviving.push(shot);
		else if (!shot.pulls) {
			burst(world, { x: shot.x, y: shot.y, z: 0.8 }, 4, "shot");
		}
	}
	world.shots = surviving;
}

const hitsColumn = ({ arena: { column } }: World, shot: Shot) =>
	circlesOverlap(shot, shot.radius, column, column.radius);

function hitsRival(world: World, shot: Shot): boolean {
	const target = rival(world, shot.owner);
	if (target.dead > 0 || target.falling) return false;
	if (!circlesOverlap(shot, shot.radius, target, target.hero.body.radius)) return false;
	const speed = Math.hypot(shot.vx, shot.vy) || 1;
	const push = shot.pulls
		? direction(target, shot.owner)
		: { x: shot.vx / speed, y: shot.vy / speed };
	return applyHit(world, target, push, shot.hit);
}
