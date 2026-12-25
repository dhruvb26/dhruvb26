/**
 * Colours for everything drawn by code on top of the arena picture, as hue-shifted ramps from dark to
 * light. Crates and the column are painted with palette ids, so "one step darker" is a lookup, never a blend.
 */
export const PALETTE = {
	// night
	n0: "#0b0a1c",
	n1: "#171535",
	n2: "#272050",
	n3: "#3d2d66",
	n4: "#5a3b78",
	// dusk glow
	d0: "#86447c",
	d1: "#b54f74",
	d2: "#dc6a66",
	d3: "#f2925f",
	d4: "#fbbd6e",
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
	a0: "#38213f",
	a1: "#5b3947",
	a2: "#7c4e4c",
	a3: "#9d6c58",
	a4: "#bc8d6c",
	a5: "#d3ad88",
	a6: "#e6cca8",
	a7: "#f6e6c8",
	// crimson cloth
	b0: "#4a2038",
	b1: "#74303f",
	b2: "#a24444",
	b3: "#cf614e",
	// skin and wood
	k0: "#8a4a3a",
	k1: "#bd7a50",
	k2: "#e5aa74",
	// bronze and gold
	g0: "#9a5a2a",
	g1: "#dc9630",
	g2: "#fbce52",
	// spirit flame: the player's, then the rival's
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

/** Interface colours: monochrome and one accent. Mirrored in styles/base.css. */
export const UI_COLORS = {
	panel: "#0a0a0a",
	border: "#333333",
	text: "#fafafa",
	muted: "#a1a1a1",
	accent: "#155dfc",
} as const;

export type ColorName = keyof typeof PALETTE;

/** Dark, middle and bright flame for each fighter slot. */
export const FLAMES: [ColorName, ColorName, ColorName][] = [
	["f0", "f1", "f2"],
	["e0", "e1", "e2"],
];
/** Index into the palette; 0 is transparent. */
export type ColorId = number;

const NAMES = Object.keys(PALETTE) as ColorName[];

export const TRANSPARENT: ColorId = 0;
export const ID = Object.fromEntries(NAMES.map((name, i) => [name, i + 1])) as Record<
	ColorName,
	ColorId
>;

const channels = (hex: string) => {
	const value = Number.parseInt(hex.slice(1), 16);
	return [value >> 16, (value >> 8) & 255, value & 255] as const;
};

/** Palette id -> packed little-endian RGBA, ready for an ImageData buffer. */
export const PACKED = new Uint32Array([
	0,
	...NAMES.map((name) => {
		const [red, green, blue] = channels(PALETTE[name]);
		return ((255 << 24) | (blue << 16) | (green << 8) | red) >>> 0;
	}),
]);

const idByPacked = new Map(Array.from(PACKED, (packed, id) => [packed, id]));
/** Prop images are saved in palette colours, so this is an exact lookup. */
export const idFromPacked = (packed: number): ColorId => idByPacked.get(packed) ?? TRANSPARENT;

export const ramp = (names: string): ColorId[] =>
	names.split(" ").map((name) => ID[name as ColorName]);

/** Carved stone from dark to light. */
export const STONE = ramp("n1 s0 s1 s2 s3 s4 s5 s6 s7");

const SHADE_RAMPS = [
	"n0 n1 n2 n3 n4",
	"n3 d0 d1 d2 d3 d4 d5 w0",
	"n1 s0 s1 s2 s3 s4 s5 s6 s7 w0",
	"n1 a0 a1 a2 a3 a4 a5 a6 a7 w0",
	"n2 b0 b1 b2 b3 d3",
	"b0 k0 k1 k2 d5",
	"b0 g0 g1 g2 d5",
	"n3 u0 u1",
].map(ramp);

const DARKER = new Uint8Array(NAMES.length + 1);
const LIGHTER = new Uint8Array(NAMES.length + 1);
// Earlier ramps win when a colour sits in more than one.
for (const steps of [...SHADE_RAMPS].reverse()) {
	steps.forEach((id, i) => {
		DARKER[id] = steps[Math.max(0, i - 1)];
		LIGHTER[id] = steps[Math.min(steps.length - 1, i + 1)];
	});
}
DARKER[ID.w0] = ID.s6;

const shift = (table: Uint8Array) => (steps: number) => (id: ColorId) => {
	let shifted = id;
	for (let i = 0; i < steps; i++) shifted = table[shifted];
	return shifted;
};
export const darker = shift(DARKER);
export const lighter = shift(LIGHTER);
