import { RULES, VYRE } from "../rules";
import type { Fighter, HitPower, Vec, World } from "../types";
import { addShake, burst, cheer } from "./effects";
import { direction } from "./math";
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

const fillMeter = (fighter: Fighter, amount: number) => {
	fighter.special = Math.min(1, fighter.special + amount);
};

/** Knockback speed (m/s) from which a hit throws big sparks and gets the crowd going. */
const HARD_HIT = 12;

/** Shove `target` along the unit vector `push`. Returns false if they could not be hit. */
export function applyHit(world: World, target: Fighter, push: Vec, power: HitPower): boolean {
	if (target.invuln > 0 || target.dead > 0 || target.dash) return false;

	const speed = (power.base + (power.scale * target.dmg) / 100) / target.char.weight;

	target.knockX = push.x * speed;
	target.knockY = push.y * speed;
	target.stun = 0.14 + speed * 0.022;
	target.charging = false;
	target.dmg += power.damage;
	const { chargeDealt, chargeTaken } = VYRE.moves.special;
	const dealer = rival(world, target);
	fillMeter(target, power.damage * chargeTaken);
	// A dragon does not pay for the next one.
	if (!world.dragons.some(({ owner }) => owner === dealer)) {
		fillMeter(dealer, power.damage * chargeDealt);
	}
	target.hitFlash = 0.18;

	const { x, y } = target;
	world.freeze = Math.min(0.11, 0.03 + speed * 0.004);
	addShake(world, 3 + speed * 0.5);
	burst(world, { x, y, z: 1 }, 8 + Math.floor(speed), speed > HARD_HIT ? "impact" : "hit");
	if (speed > HARD_HIT) cheer(world, "hit", x, y);
	world.texts.push({ kind: "hit", x, y, z: 2.2, life: 0.7, text: `${Math.round(target.dmg)}%` });
	return true;
}
