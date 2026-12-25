/** Short-lived things the simulation leaves behind for the renderer: sparks, rings, numbers. */
import type { Cheer, ParticleKind, Position, World } from "../types";
import { randomBetween, TAU } from "./math";

export function addShake(world: World, amount: number): void {
	world.shake = Math.max(world.shake, amount);
}

export function burst(world: World, at: Position, count: number, kind: ParticleKind): void {
	const between = (min: number, max: number) => randomBetween(world.random, min, max);
	for (let i = 0; i < count; i++) {
		const angle = between(0, TAU);
		const speed = between(2, 8);
		world.particles.push({
			kind,
			...at,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed,
			vz: between(2, 7),
			life: between(0.25, 0.55),
			size: between(0.06, 0.16),
		});
	}
}

/** Seconds until the stands have settled down again. */
const CHEER_LIFE = 6;

/** Give the audience something to jump up for. */
export function cheer(world: World, kind: Cheer["kind"], x: number, y: number): void {
	world.cheers.push({ kind, x, y, age: 0 });
}

/** Effects keep moving through hit-stop and behind menus. */
export function updateEffects(world: World, dt: number): void {
	const particleGravity = 18;
	world.shake = Math.max(0, world.shake - dt * 40);
	for (const it of world.cheers) it.age += dt;
	for (const particle of world.particles) {
		particle.life -= dt;
		particle.x += particle.vx * dt;
		particle.y += particle.vy * dt;
		particle.z += particle.vz * dt;
		particle.vz -= particleGravity * dt;
	}
	for (const text of world.texts) {
		text.life -= dt;
		text.z += dt * 1.5;
	}
	world.cheers = world.cheers.filter(({ age }) => age < CHEER_LIFE);
	world.particles = world.particles.filter((particle) => particle.life > 0);
	world.texts = world.texts.filter((text) => text.life > 0);
}
