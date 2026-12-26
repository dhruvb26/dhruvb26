/** The bot's choice of attack, once it has decided to attack at all. */
import { onPlatform } from "../../engine/collision";
import type { Fighter, Vec, World } from "../../types";
import { metres, seconds, share } from "../../vocab";
import { flameReach } from "./dragon";
import { step } from "./step";

const TACTICS = {
	/** Further away than this the rival walks out of the breath; even then it does not always use it. */
	dragonWithin: metres(6),
	dragonOdds: share(0.6),
	/** Close enough for a Frost Step to go right through the rival. */
	stepWithin: metres(2.4),
	stepOdds: share(0.6),
	/** About as far as the cord reaches. */
	cordWithin: metres(7),
	cordOdds: share(0.3),
	/** Beyond this most needles miss, so it saves them and closes in first. */
	needlesWithin: metres(7.5),
	/** Just past the point where a tap turns into the cord, and well before it. */
	holdForCord: seconds(0.36),
	holdForNeedles: seconds(0.05),
};

export function attack(world: World, bot: Fighter, toTarget: Vec & { distance: number }): void {
	const canBurn =
		toTarget.distance < TACTICS.dragonWithin &&
		flameReach(world, bot, Math.atan2(toTarget.y, toTarget.x)) > toTarget.distance;
	if (bot.special >= 1 && canBurn && world.random() < TACTICS.dragonOdds) {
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
	} else if (toTarget.distance < TACTICS.needlesWithin) {
		bot.bot.holdA = TACTICS.holdForNeedles;
	}
}
