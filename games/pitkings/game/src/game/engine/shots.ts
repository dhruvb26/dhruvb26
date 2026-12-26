import { PLATFORM } from "../rules";
import type { Fighter, Shot, World } from "../types";
import {
	type Degrees,
	degrees,
	type Hit,
	type Metres,
	type MetresPerSecond,
	metres,
	type Seconds,
	seconds,
} from "../vocab";
import { circlesOverlap } from "./collision";
import { burst } from "./effects";
import { aimDirection, applyHit } from "./hits";
import { direction, turned } from "./math";
import { rival } from "./world";

/** Whatever flies over the rim is lost: nobody out there can be hit. */
const OUT_OF_PLAY = PLATFORM.radius + 0.3;
/** Shots start this far in front of whoever throws them. */
const ARM = metres(0.7);

interface ShotTune {
	flies: MetresPerSecond;
	radius: Metres;
	fadesAfter: Seconds;
	hit: Hit;
}

export const reachOf = ({ flies, fadesAfter }: ShotTune) => metres(ARM + flies * fadesAfter);

interface Throw {
	kind: string;
	pulls?: boolean;
	/** Starts this far to the side. */
	beside?: Metres;
	/** Turned away from the target by this much. */
	aside?: Degrees;
	/** Stays stuck in the sand for this long once it has flown its distance. */
	rests?: Seconds;
}

/** Throw something where the fighter is looking, or at the rival if that is close enough. */
export function throwShot(
	world: World,
	owner: Fighter,
	{ flies, radius, fadesAfter, hit }: ShotTune,
	{ kind, pulls = false, beside = metres(0), aside = degrees(0), rests = seconds(0) }: Throw,
): void {
	const ahead = aimDirection(world, owner);
	const aim = turned(ahead, aside);
	const x = owner.x + ahead.x * ARM - ahead.y * beside;
	const y = owner.y + ahead.y * ARM + ahead.x * beside;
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
		rests,
		pulls,
		hit,
	});
}

export function updateShots(world: World, dt: number): void {
	const surviving: Shot[] = [];
	for (const shot of world.shots) {
		if (shot.life <= 0) {
			shot.life -= dt;
			if (shot.life > -shot.rests) surviving.push(shot);
			continue;
		}
		shot.x += shot.vx * dt;
		shot.y += shot.vy * dt;
		shot.life -= dt;
		const isStopped =
			Math.hypot(shot.x, shot.y) > OUT_OF_PLAY || hitsColumn(world, shot) || hitsRival(world, shot);
		if (!isStopped && (shot.life > 0 || shot.rests > 0)) surviving.push(shot);
		else if (!shot.pulls) {
			burst(world, { x: shot.x, y: shot.y, z: 0.8 }, 4, "frost");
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
