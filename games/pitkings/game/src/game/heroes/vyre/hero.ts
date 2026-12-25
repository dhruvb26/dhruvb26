/** VYRE: a light spirit-flame duelist. Fast, easy to throw, slippery. */
import { mass, metres, metresPerSecond } from "../../vocab";
import type { Hero } from "../define";
import { bolt } from "./bolt";
import { think } from "./brain";
import { cord } from "./cord";
import { dragon } from "./dragon";
import { loadEffects } from "./effects";
import { greyed } from "./outfits";
import { step } from "./step";
import atlasUrl from "./vyre.png";

export const vyre: Hero = {
	name: "Vyre",
	summary: "Quick spirit-flame duelist. Fast, and easy to throw.",
	body: {
		/** Lighter than ordinary: he pays for his speed by flying further. */
		weight: mass(0.85),
		/** Rim to rim in about two seconds. */
		runs: metresPerSecond(6.6),
		radius: metres(0.48),
	},
	atlas: {
		url: atlasUrl,
		cellWidth: 67,
		cellHeight: 85,
		footX: 27,
		footY: 71,
		columns: 9,
		frames: [8, 8, 8, 9, 7],
		windUp: [2, 3],
	},
	outfits: [
		{ name: "Blue", flames: ["f0", "f1", "f2"] },
		{ name: "Grey", flames: ["e0", "e1", "e2"], dye: greyed },
	],
	moves: { tap: bolt, hold: cord, b: step, special: dragon },
	think,
	loadEffects,
};
