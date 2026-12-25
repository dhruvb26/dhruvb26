/** The bot's choice of attack, once it has decided to attack at all. */
import { onPlatform } from "../../engine/collision";
import type { Fighter, Vec, World } from "../../types";
import { metres, seconds, share } from "../../vocab";
import { step } from "./step";

const TACTICS = {
	/** It saves the dragon until the rival is at least this close, and then does not always use it. */
	dragonWithin: metres(8),
	dragonOdds: share(0.6),
	/** Close enough for a Flash Step to go right through the rival. */
	stepWithin: metres(2.4),
	stepOdds: share(0.6),
	/** About as far as the cord reaches. */
	cordWithin: metres(7),
	cordOdds: share(0.3),
	/** Just past the point where a tap turns into the cord, and well before it. */
	holdForCord: seconds(0.36),
	holdForBolt: seconds(0.05),
};

export function attack(world: World, bot: Fighter, toTarget: Vec & { distance: number }): void {
	const isInSweep = toTarget.distance < TACTICS.dragonWithin;
	if (bot.special >= 1 && isInSweep && world.random() < TACTICS.dragonOdds) {
		bot.input.special = true;
		return;
	}
	const roll = world.random();
	const { dashes, lasts } = step.tune;
	const dashLength = dashes * lasts + 0.1;
	const landsSafely = onPlatform(bot.x + toTarget.x * dashLength, bot.y + toTarget.y * dashLength);
	const isClose = toTarget.distance < TACTICS.stepWithin;
	if (isClose && roll < TACTICS.stepOdds && bot.cdB <= 0 && landsSafely) {
		bot.input.moveX = toTarget.x;
		bot.input.moveY = toTarget.y;
		bot.input.b = true;
	} else if (roll < TACTICS.cordOdds && toTarget.distance < TACTICS.cordWithin) {
		bot.bot.holdA = TACTICS.holdForCord;
	} else bot.bot.holdA = TACTICS.holdForBolt;
}
