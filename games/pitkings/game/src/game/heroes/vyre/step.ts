import { burst } from "../../engine/effects";
import { metres, metresPerSecond, percent, seconds } from "../../vocab";
import { defineMove } from "../define";

const inTheAir = {
	/** Up again by a good metre while the dash carries him back over the sand. */
	lift: metresPerSecond(9),
	/** Deeper than this it is too late to use it. */
	downTo: metres(5),
};

/**
 * A dash. He cannot be hit during it, and it shoves anyone in the way. It also works while
 * falling: that is his way back, once per fall.
 */
export const step = defineMove({
	name: "Frost Step",
	caption: "Dashes through anyone in the way in a burst of frost. Also saves him from a fall.",
	input: { button: "b", held: false },
	tune: {
		/** Dodge one thing, not everything. */
		cooldown: seconds(1.4),
		windUp: seconds(0),
		dashes: metresPerSecond(25),
		/** Together with the speed: 4.5 metres, enough to pass right through a rival. */
		lasts: seconds(0.18),
		/** Shoves whoever is this close to his path. */
		shovesWithin: metres(1.2),
		hit: {
			damage: percent(6),
			/** Close to the rim this is what sends people over. */
			shove: metresPerSecond(8),
			shovePer100: metresPerSecond(8),
		},
		inTheAir,
	},
	range: ({ dashes, lasts, shovesWithin }) => metres(dashes * lasts + shovesWithin),
	worksFallingTo: inTheAir.downTo,
	perform: (world, fighter, { dashes, lasts, shovesWithin, hit }) => {
		const { moveX, moveY } = fighter.input;
		const tilt = Math.hypot(moveX, moveY);
		if (tilt >= 0.2) {
			fighter.faceX = moveX / tilt;
			fighter.faceY = moveY / tilt;
		}
		fighter.dash = {
			timeLeft: lasts,
			vx: fighter.faceX * dashes,
			vy: fighter.faceY * dashes,
			shovesWithin,
			hit,
			landed: false,
		};
		burst(world, { x: fighter.x, y: fighter.y, z: fighter.z + 0.4 }, 9, "frost");
		if (fighter.falling) {
			fighter.vz = inTheAir.lift;
			fighter.airUsed = true;
		}
	},
});
