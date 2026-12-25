/** The rival's brain: pick a heading, keep off the edge, attack every so often. */
import { onPlatform } from "../../engine/collision";
import { direction, randomBetween } from "../../engine/math";
import { rival } from "../../engine/world";
import type { Fighter, Vec, World } from "../../types";
import { metres, seconds } from "../../vocab";
import { attack } from "./tactics";

const HABITS = {
	/** How far ahead it checks for the rim: a good quarter second of running. */
	looksAhead: metres(1.8),
	/** Far enough to see a bolt coming, near enough to throw a cord... */
	keepsAway: metres(4.8),
	/** ...give or take this much before it closes in or backs off. */
	closesInBeyond: metres(0.6),
	backsOffWithin: metres(1.4),
	/** Between two attacks: quick enough to press you, slow enough to answer. */
	attacksEvery: { atLeast: seconds(0.35), atMost: seconds(0.9) },
	/** How long it circles one way before it may change its mind. */
	circlesFor: { atLeast: seconds(0.8), atMost: seconds(2) },
	/** It uses its recovery only once it is really falling. */
	recoversBelow: metres(-0.6),
};

export function think(world: World, bot: Fighter, dt: number): void {
	const { input, bot: memory } = bot;
	const target = rival(world, bot);
	const targetGone = target.dead > 0 || target.eliminated || target.falling;

	const heading = smoothSteering(bot, chooseHeading(world, bot, target, targetGone, dt), dt);
	input.moveX = heading.x;
	input.moveY = heading.y;
	input.b = false;
	input.special = false;

	if (bot.falling) {
		input.b = bot.z < HABITS.recoversBelow;
		input.a = false;
		return;
	}
	if (memory.holdA > 0) {
		memory.holdA -= dt;
		input.a = true;
		return;
	}
	input.a = false;
	memory.attackIn -= dt;
	if (memory.attackIn > 0 || targetGone || target.invuln > 0 || bot.stun > 0) return;

	memory.attackIn = randomBetween(
		world.random,
		HABITS.attacksEvery.atLeast,
		HABITS.attacksEvery.atMost,
	);
	const toTarget = direction(bot, target);
	bot.faceX = toTarget.x;
	bot.faceY = toTarget.y;
	attack(world, bot, toTarget);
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
		memory.strafeFor = randomBetween(
			world.random,
			HABITS.circlesFor.atLeast,
			HABITS.circlesFor.atMost,
		);
		memory.strafe = world.random() < 0.5 ? 1 : -1;
	}

	const home = direction(bot, { x: 0, y: 0 });
	const toTarget = direction(bot, target);
	let heading: Vec;
	if (targetGone) heading = home;
	else if (toTarget.distance > HABITS.keepsAway + HABITS.closesInBeyond) heading = toTarget;
	else if (toTarget.distance < HABITS.keepsAway - HABITS.backsOffWithin)
		heading = { x: -toTarget.x, y: -toTarget.y };
	else heading = { x: -toTarget.y * memory.strafe, y: toTarget.x * memory.strafe };

	const aheadIsSafe = onPlatform(
		bot.x + heading.x * HABITS.looksAhead,
		bot.y + heading.y * HABITS.looksAhead,
	);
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
