/** The rival's brain: pick a heading, keep off the edge, attack every so often. */
import { LATTU } from "../rules";
import type { Fighter, Vec, World } from "../types";
import { onPlatform } from "./collision";
import { direction, randomBetween } from "./math";
import { rival } from "./world";

/** How far ahead it checks for the edge. */
const LOOK_AHEAD = 1.8;
/** Distance it likes to keep from its target. */
const PREFERRED_RANGE = { minar: 1.7, lattu: 4.8 };

export function updateBot(world: World, bot: Fighter, dt: number): void {
	const { input, bot: memory } = bot;
	const target = rival(world, bot);
	const targetGone = target.dead > 0 || target.eliminated || target.falling;
	const isHeavy = bot.char.id === "minar";

	const heading = smoothSteering(bot, chooseHeading(world, bot, target, targetGone, dt), dt);
	input.moveX = heading.x;
	input.moveY = heading.y;
	input.b = false;

	if (bot.falling) {
		input.b = bot.char.canUseBInAir && bot.z < -0.6;
		input.a = false;
		return;
	}
	if (memory.holdA > 0) {
		memory.holdA -= dt;
		input.a = true;
		if (isHeavy) {
			input.moveX = 0;
			input.moveY = 0;
		}
		return;
	}
	input.a = false;
	memory.attackIn -= dt;
	if (memory.attackIn > 0 || targetGone || target.invuln > 0 || bot.stun > 0) return;

	memory.attackIn = randomBetween(world.random, 0.35, 0.9);
	const toTarget = direction(bot, target);
	bot.faceX = toTarget.x;
	bot.faceY = toTarget.y;
	if (isHeavy) attackAsMinar(world, bot, toTarget.distance);
	else attackAsLattu(world, bot, toTarget);
}

function chooseHeading(
	world: World,
	bot: Fighter,
	target: Fighter,
	targetGone: boolean,
	dt: number,
): Vec {
	const memory = bot.bot;
	memory.strafeFor -= dt;
	if (memory.strafeFor <= 0) {
		memory.strafeFor = randomBetween(world.random, 0.8, 2);
		memory.strafe = world.random() < 0.5 ? 1 : -1;
	}

	const home = direction(bot, { x: 0, y: 0 });
	const toTarget = direction(bot, target);
	const range = PREFERRED_RANGE[bot.char.id];
	let heading: Vec;
	if (targetGone) heading = home;
	else if (toTarget.distance > range + 0.6) heading = toTarget;
	else if (toTarget.distance < range - 1.4) heading = { x: -toTarget.x, y: -toTarget.y };
	else heading = { x: -toTarget.y * memory.strafe, y: toTarget.x * memory.strafe };

	const aheadIsSafe = onPlatform(bot.x + heading.x * LOOK_AHEAD, bot.y + heading.y * LOOK_AHEAD);
	return bot.falling || !aheadIsSafe ? home : heading;
}

/** Ease between headings: snapping between two of them makes the sprite flicker. */
function smoothSteering({ bot: memory }: Fighter, wanted: Vec, dt: number): Vec {
	const ease = Math.min(1, dt * 7);
	memory.steerX += (wanted.x - memory.steerX) * ease;
	memory.steerY += (wanted.y - memory.steerY) * ease;
	const strength = Math.hypot(memory.steerX, memory.steerY);
	if (strength < 0.3) return { x: 0, y: 0 };
	return { x: memory.steerX / strength, y: memory.steerY / strength };
}

function attackAsMinar(world: World, bot: Fighter, range: number): void {
	const roll = world.random();
	if (range < 2.6) bot.bot.holdA = 0.06;
	else if (range < 4.8 && roll < 0.5) bot.bot.holdA = randomBetween(world.random, 0.5, 1.1);
	else if (roll < 0.3 && bot.cdB <= 0) bot.input.b = true;
}

function attackAsLattu(world: World, bot: Fighter, toTarget: Vec & { distance: number }): void {
	const roll = world.random();
	const { speed, duration } = LATTU.moves.b;
	const dashLength = speed * duration + 0.1;
	const landsSafely = onPlatform(bot.x + toTarget.x * dashLength, bot.y + toTarget.y * dashLength);
	if (toTarget.distance < 2.4 && roll < 0.6 && bot.cdB <= 0 && landsSafely) {
		bot.input.moveX = toTarget.x;
		bot.input.moveY = toTarget.y;
		bot.input.b = true;
	} else if (roll < 0.3 && toTarget.distance < 7) bot.bot.holdA = 0.36;
	else bot.bot.holdA = 0.05;
}
