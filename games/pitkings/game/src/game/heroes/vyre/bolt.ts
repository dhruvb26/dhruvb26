import { reachOf, throwShot } from "../../engine/shots";
import { metres, metresPerSecond, percent, seconds } from "../../vocab";
import { defineMove } from "../define";

/** Fast, light poke: an open-palm strike that throws a bolt. */
export const bolt = defineMove({
	name: "Spirit Bolt",
	caption: "A quick palm strike that throws a bolt of spirit flame.",
	input: { button: "a", held: false },
	tune: {
		/** Three a second: enough to keep someone busy, not enough to wall them off. */
		cooldown: seconds(0.3),
		/** Out the moment the button is let go. */
		windUp: seconds(0),
		/** From start mark to start mark in half a second: you can still sidestep it. */
		flies: metresPerSecond(16),
		/** Forgiving, but it does not clip you round the column. */
		radius: metres(0.3),
		/** Almost the width of the platform. */
		fadesAfter: seconds(0.8),
		hit: {
			damage: percent(5),
			/** A nudge, never a ring-out by itself. */
			shove: metresPerSecond(5),
			shovePer100: metresPerSecond(6),
		},
	},
	range: reachOf,
	perform: (world, fighter, tune) => throwShot(world, fighter, tune, { kind: "bolt" }),
});
