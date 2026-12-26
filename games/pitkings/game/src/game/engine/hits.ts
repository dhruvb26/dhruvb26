import { RULES, shoveSpeed } from "../rules";
import type { Fighter, Vec, World } from "../types";
import { type Hit, percent } from "../vocab";
import { addShake, burst, cheer } from "./effects";
import { direction, distance } from "./math";
import { rival } from "./world";

/** Soft aim assist: if the rival is roughly where you are facing, aim straight at them. */
export function aimDirection(world: World, fighter: Fighter): Vec {
	const facing = { x: fighter.faceX, y: fighter.faceY };
	const target = rival(world, fighter);
	if (target.dead > 0) return facing;
	const toTarget = direction(fighter, target);
	const alignment = toTarget.x * facing.x + toTarget.y * facing.y;
	return fighter.isBot || alignment > RULES.aimHelp ? toTarget : facing;
}

const fillMeter = (fighter: Fighter, amount: number) => {
	fighter.special = Math.min(1, fighter.special + amount);
};

/** Hits in quick succession count up in one number instead of piling several on each other. */
function showDamage(world: World, { x, y, dmg }: Fighter): void {
	const text = `${Math.round(dmg)}%`;
	const latest = world.texts.filter(({ kind }) => kind === "hit").at(-1);
	if (latest && latest.life > 0.5 && distance(latest, { x, y }) < 1) latest.text = text;
	else world.texts.push({ kind: "hit", x, y, z: 2.2, life: 0.7, text });
}

/** Shove `target` along the unit vector `push`. Returns false if they could not be hit. */
export function applyHit(world: World, target: Fighter, push: Vec, hit: Hit): boolean {
	if (target.invuln > 0 || target.dead > 0 || target.dash) return false;

	const speed = shoveSpeed(hit, target.dmg, target.hero.body.weight);
	const kept = hit.addsUp ? 1 : 0;
	target.knockX = target.knockX * kept + push.x * speed;
	target.knockY = target.knockY * kept + push.y * speed;
	const stun = RULES.stunned + speed * RULES.stunnedPerSpeed;
	target.stun = hit.addsUp ? Math.max(target.stun, stun) : stun;
	target.charging = false;
	target.dmg = percent(target.dmg + hit.damage);
	const dealer = rival(world, target);
	fillMeter(target, hit.damage * target.hero.moves.special.tune.fillsBy.taking);
	// A super does not pay for the next one.
	if (!world.summons.some(({ owner }) => owner === dealer)) {
		fillMeter(dealer, hit.damage * dealer.hero.moves.special.tune.fillsBy.dealing);
	}
	target.hitFlash = 0.18;

	const { x, y } = target;
	world.freeze = Math.min(RULES.hitStopAtMost, RULES.hitStop + speed * RULES.hitStopPerSpeed);
	addShake(world, 3 + speed * 0.5);
	burst(world, { x, y, z: 1 }, 8 + Math.floor(speed), speed > RULES.hardHit ? "impact" : "hit");
	if (speed > RULES.hardHit) cheer(world, "hit", x, y);
	showDamage(world, target);
	return true;
}
