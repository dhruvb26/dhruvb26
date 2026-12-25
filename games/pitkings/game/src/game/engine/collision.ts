/**
 * All the physics this game needs: one round platform and circles that push each other.
 */
import { PLATFORM } from "../rules";
import type { Fighter, Vec } from "../types";

export const onPlatform = (x: number, y: number) => Math.hypot(x, y) <= PLATFORM.radius;

export const circlesOverlap = (a: Vec, aRadius: number, b: Vec, bRadius: number) =>
	Math.hypot(a.x - b.x, a.y - b.y) < aRadius + bRadius;

/** Slide a fighter out of a solid circle. */
export function pushOutOf(fighter: Fighter, obstacle: Vec, obstacleRadius: number): void {
	const dx = fighter.x - obstacle.x;
	const dy = fighter.y - obstacle.y;
	const gap = Math.hypot(dx, dy);
	const minimum = obstacleRadius + fighter.hero.body.radius;
	if (gap >= minimum || gap < 0.0001) return;
	fighter.x = obstacle.x + (dx / gap) * minimum;
	fighter.y = obstacle.y + (dy / gap) * minimum;
}

/** Someone already below the sand must not drift back inside the platform's stone. */
export function pushAwayFromCentre(fighter: Fighter): void {
	const nudge = 0.3;
	const fromCentre = Math.hypot(fighter.x, fighter.y) || 1;
	fighter.x += (fighter.x / fromCentre) * nudge;
	fighter.y += (fighter.y / fromCentre) * nudge;
}
