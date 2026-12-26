import { reachOf, throwShot } from "../../engine/shots";
import { count, degrees, metres, metresPerSecond, percent, seconds } from "../../vocab";
import { defineMove } from "../define";

/** Fast, light poke: he throws his coat open and a fan of icicles shoots out of it. */
export const needles = defineMove({
	name: "Frost Needles",
	caption: "Flares his coat open and shoots a fan of icicles out of it.",
	input: { button: "a", held: false },
	tune: {
		/** With the wind-up: about two and a half volleys a second. */
		cooldown: seconds(0.3),
		/** Just long enough to see the coat open. */
		windUp: seconds(0.1),
		hits: count(5),
		/** They leave side by side across the open coat... */
		coat: metres(0.8),
		/** ...and fan out by this much from the first to the last: up close four or five of them
		 * hit, across the ring two or three. */
		spreads: degrees(15),
		/** Six metres in a third of a second: you can still sidestep most of them. */
		flies: metresPerSecond(20),
		/** Thin: slipping between two of them is possible, not likely. */
		radius: metres(0.16),
		/** A little over the platform's radius, then they stick in the sand. */
		fadesAfter: seconds(0.4),
		/** Only to look at: they hurt nobody any more. */
		rests: seconds(0.9),
		hit: {
			/** A full volley is 5%, a third of it is hardly worth the button. */
			damage: percent(1),
			/** All five together are a nudge, never a ring-out by themselves. */
			shove: metresPerSecond(1),
			shovePer100: metresPerSecond(1.2),
			addsUp: true,
		},
	},
	range: reachOf,
	perform: (world, fighter, tune) => {
		const { hits, coat, spreads, rests } = tune;
		for (let i = 0; i < hits; i++) {
			const side = i / (hits - 1) - 0.5;
			throwShot(world, fighter, tune, {
				kind: "needle",
				beside: metres(coat * side),
				aside: degrees(spreads * side),
				rests,
			});
		}
	},
});
