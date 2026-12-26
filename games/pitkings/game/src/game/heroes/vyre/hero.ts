/** VYRE: a light frost duelist who carries a dragon egg. Fast, easy to throw, slippery. */
import { mass, metres, metresPerSecond } from "../../vocab";
import type { Hero } from "../define";
import { think } from "./brain";
import { cord } from "./cord";
import { dragon } from "./dragon";
import { loadEffects } from "./effects";
import { needles } from "./needles";
import { greyed } from "./outfits";
import { step } from "./step";
import layout from "./vyre.json";
import atlasUrl from "./vyre.png";

export const vyre: Hero = {
	name: "Vyre",
	summary: "Quick frost duelist with a dragon egg. Fast, and easy to throw.",
	body: {
		/** Lighter than ordinary: he pays for his speed by flying further. */
		weight: mass(0.85),
		/** Rim to rim in about two seconds. */
		runs: metresPerSecond(6.6),
		radius: metres(0.48),
	},
	/** Picture and layout both come from tools/heroes/pack.ts. */
	atlas: {
		url: atlasUrl,
		layout,
		/** Where the egg stands on his hand, facing each way. */
		holds: {
			s: { x: 9, y: -22 },
			se: { x: 8, y: -22 },
			e: { x: 6, y: -22 },
			ne: { x: 9, y: -23 },
			n: { x: 9, y: -23 },
			nw: { x: -9, y: -23 },
			w: { x: -6, y: -22 },
			sw: { x: -8, y: -22 },
		},
	},
	outfits: [
		{ name: "Blue", tones: ["f0", "f1", "f2"] },
		{ name: "Grey", tones: ["e0", "e1", "e2"], dye: greyed },
	],
	moves: { tap: needles, hold: cord, b: step, special: dragon },
	think,
	loadEffects,
};
