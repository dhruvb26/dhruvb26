import { reachOf, throwShot } from "../../engine/shots";
import { metres, metresPerSecond, percent, seconds } from "../../vocab";
import { defineMove } from "../define";

/** A cord that yanks whoever it hits toward him. */
export const cord = defineMove({
	name: "Spirit Cord",
	caption: "Lashes out a cord of flame and yanks the rival in.",
	input: { button: "a", held: true },
	tune: {
		/** Long enough that a miss gives the rival a turn. */
		cooldown: seconds(1.2),
		/** Hold the button this long and the tap becomes the cord. */
		windUp: seconds(0.3),
		/** Faster than a bolt, because the wind-up already gave it away. */
		flies: metresPerSecond(20),
		radius: metres(0.35),
		/** A little over the platform's radius. */
		fadesAfter: seconds(0.38),
		hit: {
			damage: percent(4),
			/** Almost five metres: from full stretch to well within Flash Step range. */
			shove: metresPerSecond(13),
			shovePer100: metresPerSecond(5),
		},
	},
	range: reachOf,
	perform: (world, fighter, tune) => throwShot(world, fighter, tune, { kind: "cord", pulls: true }),
});
