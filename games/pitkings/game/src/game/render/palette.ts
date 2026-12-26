import type { Fighter } from "../types";

/**
 * Colours for everything drawn by code on top of the pictures, as ramps from dark to light.
 * column.png is saved in these colours too, which lets the game repaint it pixel by pixel.
 */
export const PALETTE = {
	// night
	n0: "#0b0a1c",
	n1: "#171535",
	// sparks
	d2: "#dc6a66",
	d3: "#f2925f",
	d5: "#fee3a0",
	// carved stone
	s0: "#2b2244",
	s1: "#45355a",
	s2: "#66506b",
	s3: "#8b6f79",
	s4: "#af8f88",
	s5: "#cfaf9a",
	s6: "#e8d0b2",
	s7: "#f9ebcf",
	// arena sand
	a3: "#9d6c58",
	a5: "#d3ad88",
	a7: "#f6e6c8",
	// crimson, in the ivy on the column
	b0: "#4a2038",
	b1: "#74303f",
	// gold
	g0: "#6b3f1d",
	g1: "#c4832b",
	g2: "#fbce52",
	g3: "#fff3b0",
	// frost and ghost light: the player's, then the rival's
	f0: "#2145b8",
	f1: "#2e9df0",
	f2: "#a4ecff",
	e0: "#4b4e5a",
	e1: "#a9adb9",
	e2: "#f1f3f8",
	// team rings and hit flash
	u0: "#155dfc",
	u1: "#74b0f4",
	w0: "#fffdf0",
} as const;

/** Text over the scene, in the same black and white as styles/base.css. */
export const TEXT_COLORS = { outline: "#0a0a0a", fill: "#fafafa" } as const;

export type ColorName = keyof typeof PALETTE;

/** Dark, middle and bright tone of the outfit a fighter wears. */
export const tonesOf = ({ hero, slot }: Fighter) => hero.outfits[slot].tones;
