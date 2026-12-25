import { ARENA, RULES, VYRE } from "../rules";
import type { Dash, Fighter, World } from "../types";
import { onPlatform, pushAwayFromCentre, pushOutOf } from "./collision";
import { addShake, burst, cheer } from "./effects";
import { applyHit } from "./hits";
import { distance } from "./math";
import { performMove } from "./moves";
import { placeFighter, rival } from "./world";

const countDown = (seconds: number, dt: number) => Math.max(0, seconds - dt);

/** True once A has been held long enough to be the hold move. */
export const isHolding = (fighter: Fighter) =>
	fighter.charging && fighter.charge > fighter.char.holdAt;

export function updateFighter(world: World, fighter: Fighter, dt: number): void {
	if (fighter.eliminated) return;
	if (fighter.dead > 0) {
		fighter.dead -= dt;
		if (fighter.dead <= 0) respawn(fighter);
		return;
	}
	fighter.cdA = countDown(fighter.cdA, dt);
	fighter.cdB = countDown(fighter.cdB, dt);
	fighter.stun = countDown(fighter.stun, dt);
	fighter.invuln = countDown(fighter.invuln, dt);
	fighter.hitFlash = countDown(fighter.hitFlash, dt);
	fighter.summoning = countDown(fighter.summoning, dt);
	if (world.practice) {
		fighter.special = Math.min(1, fighter.special + dt / VYRE.moves.special.practiceRefill);
	}

	handleButtons(world, fighter, dt);
	walk(fighter, dt);
	if (fighter.dash) travelDash(world, fighter, fighter.dash, dt);
	else {
		fighter.x += (fighter.vx + fighter.knockX) * dt;
		fighter.y += (fighter.vy + fighter.knockY) * dt;
	}
	const remaining = Math.exp(-dt * RULES.knockbackDecay);
	fighter.knockX *= remaining;
	fighter.knockY *= remaining;

	updateHeight(world, fighter, dt);
	if (!(fighter.falling || fighter.dropping) && fighter.dead <= 0) resolveOverlaps(world, fighter);
}

function respawn(fighter: Fighter): void {
	placeFighter(fighter, fighter.spawn.x * 0.5, fighter.spawn.y * 0.5, RULES.respawnHeight);
	fighter.dead = 0;
	fighter.dmg = 0;
	fighter.stun = 0;
	fighter.airUsed = false;
	fighter.dropping = true;
	fighter.invuln = RULES.respawnInvulnerable;
}

/** A is tap-or-hold (it fires on release), B and the super fire on press. */
function handleButtons(world: World, fighter: Fighter, dt: number): void {
	const { input, char } = fighter;
	const canAct = fighter.stun <= 0 && !fighter.dropping && fighter.summoning <= 0;
	const pressedA = input.a && !fighter.previousA;
	const pressedB = input.b && !fighter.previousB;
	const pressedSpecial = input.special && !fighter.previousSpecial;

	if (canAct && pressedSpecial && fighter.special >= 1 && !fighter.falling && !fighter.dash) {
		fighter.charging = false;
		performMove(world, fighter, "special");
	}

	const isFree = canAct && fighter.summoning <= 0;
	if (isFree && pressedA && fighter.cdA <= 0 && !fighter.falling) {
		fighter.charging = true;
		fighter.charge = 0;
	}
	if (fighter.charging) {
		fighter.charge += dt;
		if (fighter.falling) fighter.charging = false;
		else if (!input.a) {
			fighter.charging = false;
			if (fighter.charge < char.holdAt) performMove(world, fighter, "tap");
			else performMove(world, fighter, "hold");
		}
	}

	const canRecover = !fighter.airUsed && fighter.z > -VYRE.moves.b.airDepth;
	if (isFree && pressedB && fighter.cdB <= 0 && (!fighter.falling || canRecover)) {
		performMove(world, fighter, "b");
	}
	fighter.previousA = input.a;
	fighter.previousB = input.b;
	fighter.previousSpecial = input.special;
}

/** Ease walking speed toward what the stick asks for. */
function walk(fighter: Fighter, dt: number): void {
	const { input, char } = fighter;
	const tilt = Math.hypot(input.moveX, input.moveY);
	const moving = tilt > 0.1;

	const isHeld = fighter.stun > 0 || fighter.summoning > 0;
	let control = isHeld ? 0 : 1;
	if (fighter.falling) control *= RULES.airControl;

	const speed = moving ? (char.speed * control) / Math.max(1, tilt) : 0;
	const ease = Math.min(1, dt * 12);
	fighter.vx += (input.moveX * speed - fighter.vx) * ease;
	fighter.vy += (input.moveY * speed - fighter.vy) * ease;

	if (moving && !isHeld) {
		fighter.faceX = input.moveX / tilt;
		fighter.faceY = input.moveY / tilt;
		fighter.walk += dt * char.speed * 1.6;
	}
}

function travelDash(world: World, fighter: Fighter, dash: Dash, dt: number): void {
	fighter.x += dash.vx * dt;
	fighter.y += dash.vy * dt;
	dash.timeLeft -= dt;
	const target = rival(world, fighter);
	const { reach, power } = VYRE.moves.b;
	if (!(dash.hit || target.falling) && distance(fighter, target) < reach) {
		const speed = Math.hypot(dash.vx, dash.vy);
		dash.hit = applyHit(world, target, { x: dash.vx / speed, y: dash.vy / speed }, power);
	}
	if (dash.timeLeft <= 0) fighter.dash = null;
}

/** Standing, dropping in, falling, climbing back, or gone. */
function updateHeight(world: World, fighter: Fighter, dt: number): void {
	const supported = onPlatform(fighter.x, fighter.y);

	if (fighter.dropping) {
		fighter.vz -= RULES.gravity * dt;
		fighter.z += fighter.vz * dt;
		if (fighter.z <= 0) {
			fighter.z = 0;
			fighter.vz = 0;
			fighter.dropping = false;
			burst(world, { x: fighter.x, y: fighter.y, z: 0 }, 6, "dust");
		}
		return;
	}
	if (!fighter.falling) {
		// A dash glides over the edge; you only fall once it ends.
		if (!(supported || fighter.dash)) {
			fighter.falling = true;
			fighter.vz = 0;
			fighter.charging = false;
		}
		return;
	}

	fighter.vz -= RULES.gravity * dt;
	fighter.z += fighter.vz * dt;
	const withinReach = fighter.z > -RULES.ledgeForgiveness;
	if (supported && withinReach && fighter.vz <= 0.5) {
		fighter.falling = false;
		fighter.z = 0;
		fighter.vz = 0;
		fighter.airUsed = false;
	} else if (supported && !withinReach) pushAwayFromCentre(fighter);
	if (fighter.z < RULES.koDepth) ringOut(world, fighter);
}

function resolveOverlaps(world: World, fighter: Fighter): void {
	pushOutOf(fighter, ARENA.column, ARENA.column.radius);
	const target = rival(world, fighter);
	if (target.dead <= 0 && !target.eliminated && !target.falling && !fighter.dash) {
		pushOutOf(fighter, target, target.char.radius * 0.8);
	}
}

function ringOut(world: World, fighter: Fighter): void {
	fighter.dead = RULES.respawnDelay;
	fighter.falling = false;
	fighter.charging = false;
	fighter.dash = null;
	fighter.summoning = 0;
	addShake(world, 14);
	cheer(world, "ringOut", fighter.x, fighter.y);

	// Keep the banner near the edge they left from, but over the platform.
	const fromCentre = Math.hypot(fighter.x, fighter.y) || 1;
	const pullIn = Math.min(1, (ARENA.radius - 1) / fromCentre);
	world.texts.push({
		kind: "ringOut",
		x: fighter.x * pullIn,
		y: fighter.y * pullIn,
		z: 1,
		life: 1.2,
		text: "Ring out!",
	});

	if (world.practice || world.winner) return;
	fighter.stocks--;
	if (fighter.stocks > 0) return;
	fighter.eliminated = true;
	world.winner = rival(world, fighter);
	world.endTimer = RULES.endDelay;
}
