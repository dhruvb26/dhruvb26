import { MINAR, RULES } from "../rules";
import type { Fighter, HitPower, Vec, World } from "../types";
import { addShake, burst } from "./effects";
import { direction } from "./math";
import { removeStack } from "./stacks";
import { rival } from "./world";

/** Soft aim assist: if the rival is roughly where you are facing, aim straight at them. */
export function aimDirection(world: World, fighter: Fighter): Vec {
	const facing = { x: fighter.faceX, y: fighter.faceY };
	const target = rival(world, fighter);
	if (target.dead > 0) return facing;
	const toTarget = direction(fighter, target);
	const alignment = toTarget.x * facing.x + toTarget.y * facing.y;
	return fighter.isBot || alignment > RULES.aimAssist ? toTarget : facing;
}

/** Shove `target` along the unit vector `push`. Returns false if they could not be hit. */
export function applyHit(world: World, target: Fighter, push: Vec, power: HitPower): boolean {
	if (target.invuln > 0 || target.dead > 0 || target.dash) return false;

	const armoured = target.charging && target.char.rootedWhileCharging;
	const armour = armoured ? RULES.chargeArmour : 1;
	const speed = ((power.base + (power.scale * target.dmg) / 100) / target.char.weight) * armour;

	target.knockX = push.x * speed;
	target.knockY = push.y * speed;
	target.stun = armoured ? 0 : 0.14 + speed * 0.022;
	if (!armoured) target.charging = false;
	target.dmg += power.damage;
	target.hitFlash = 0.18;

	const { x, y } = target;
	world.freeze = Math.min(0.11, 0.03 + speed * 0.004);
	addShake(world, 3 + speed * 0.5);
	burst(world, { x, y, z: 1 }, 8 + Math.floor(speed), speed > 12 ? "impact" : "hit");
	world.texts.push({ kind: "hit", x, y, z: 2.2, life: 0.7, text: `${Math.round(target.dmg)}%` });
	return true;
}

interface Shockwave {
	range: number;
	/** 360 = all around, less = a cone centred on `aim`. */
	arcDeg: number;
	aim: Vec;
	power: HitPower;
}

/** An instant blast from a fighter. Hits the rival and launches any block stack it touches. */
export function shockwave(world: World, fighter: Fighter, wave: Shockwave): void {
	const { range, arcDeg, aim, power } = wave;
	world.rings.push({
		x: fighter.x,
		y: fighter.y,
		radiusFrom: 0.4,
		radiusTo: range,
		age: 0,
		life: 0.25,
		arcDeg,
		aimX: aim.x,
		aimY: aim.y,
	});

	const minimumAlignment = Math.cos((arcDeg * Math.PI) / 360);
	const inArc = (to: Vec) => arcDeg >= 360 || to.x * aim.x + to.y * aim.y > minimumAlignment;

	const target = rival(world, fighter);
	const toTarget = direction(fighter, target);
	const reached = toTarget.distance < range + target.char.radius;
	if (reached && inArc(toTarget) && !target.falling) applyHit(world, target, toTarget, power);

	const { launched } = MINAR.moves.b;
	for (const stack of world.stacks) {
		const toStack = direction(fighter, stack);
		if (toStack.distance >= range + stack.radius || !inArc(toStack)) continue;
		removeStack(world, stack);
		world.shots.push({
			kind: "stack",
			owner: fighter,
			x: stack.x,
			y: stack.y,
			previous: { x: stack.x, y: stack.y },
			vx: toStack.x * launched.speed,
			vy: toStack.y * launched.speed,
			radius: launched.radius,
			life: launched.life,
			power: launched.power,
		});
	}
}
