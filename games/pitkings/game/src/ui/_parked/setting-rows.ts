/** The settings screen is generated from this list. */
import type { Settings } from "../../settings";

type KeysHolding<Value> = {
	[Key in keyof Settings]: Settings[Key] extends Value ? Key : never;
}[keyof Settings];

interface RowBase {
	label: string;
	/** One sentence shown while the row is selected. */
	about: string;
}
export interface ToggleRow extends RowBase {
	kind: "toggle";
	id: KeysHolding<boolean>;
}
export interface SliderRow extends RowBase {
	kind: "slider";
	id: KeysHolding<number>;
	min: number;
}
export interface ChoiceRow extends RowBase {
	kind: "choice";
	id: "stickSide" | "camera" | "pixelScale";
	options: { label: string; value: Partial<Settings> }[];
}
export type SettingRow = ToggleRow | SliderRow | ChoiceRow;

export const SLIDER_BLOCKS = 10;

export const GROUPS: { title: string; rows: SettingRow[] }[] = [
	{
		title: "Controls",
		rows: [
			{
				kind: "choice",
				id: "stickSide",
				label: "Move stick",
				about: "Which thumb moves your fighter. The buttons take the other side.",
				options: [
					{ label: "left side", value: { stickSide: "left" } },
					{ label: "right side", value: { stickSide: "right" } },
				],
			},
			{
				kind: "slider",
				id: "buttonSize",
				label: "Button size",
				about: "How big the on-screen A, B and S buttons are.",
				min: 1,
			},
			{
				kind: "toggle",
				id: "holdToCharge",
				label: "Hold to charge",
				about: "On: hold A for its second move. Off: double tap A instead.",
			},
			{
				kind: "toggle",
				id: "vibration",
				label: "Vibration",
				about: "A short buzz when a hit lands, on phones that support it.",
			},
		],
	},
	{
		title: "Sound",
		rows: [
			{
				kind: "slider",
				id: "music",
				label: "Music",
				about: "No music in v0.1 yet. Your level is saved for later.",
				min: 0,
			},
			{
				kind: "slider",
				id: "effects",
				label: "Effects",
				about: "No sound effects in v0.1 yet. Your level is saved for later.",
				min: 0,
			},
		],
	},
	{
		title: "Display",
		rows: [
			{
				kind: "choice",
				id: "camera",
				label: "Camera",
				about: "How much of the colosseum you see around the fight.",
				options: [
					{ label: "close", value: { camera: "close" } },
					{ label: "normal", value: { camera: "normal" } },
					{ label: "wide", value: { camera: "wide" } },
				],
			},
			{
				kind: "choice",
				id: "pixelScale",
				label: "Pixel scale",
				about: "How large each art pixel is. Auto follows the camera setting.",
				options: [
					{ label: "auto", value: { pixelScale: "auto" } },
					{ label: "2x", value: { pixelScale: 2 } },
					{ label: "3x", value: { pixelScale: 3 } },
					{ label: "4x", value: { pixelScale: 4 } },
				],
			},
			{
				kind: "toggle",
				id: "screenShake",
				label: "Screen shake",
				about: "Shakes the arena on heavy hits and ring-outs.",
			},
			{
				kind: "toggle",
				id: "reduceFlashes",
				label: "Reduce flashes",
				about: "Removes white hit flashes, fast blinking and the super meter's pulse.",
			},
		],
	},
];

export const ALL_ROWS = GROUPS.flatMap(({ rows }) => rows);

export const chosenOption = ({ id, options }: ChoiceRow, settings: Settings) =>
	Math.max(
		0,
		options.findIndex(({ value }) => value[id] === settings[id]),
	);

/** What a row becomes when nudged left (-1) or right (1). `wrap` lets enter cycle round. */
export function nudged(
	row: SettingRow,
	settings: Settings,
	by: -1 | 1,
	wrap = false,
): Partial<Settings> {
	if (row.kind === "toggle") return { [row.id]: wrap ? !settings[row.id] : by > 0 };
	if (row.kind === "slider") {
		const level = settings[row.id] + (wrap ? 0 : by);
		return { [row.id]: Math.min(SLIDER_BLOCKS, Math.max(row.min, level)) };
	}
	const count = row.options.length;
	return row.options[(chosenOption(row, settings) + by + count) % count].value;
}
