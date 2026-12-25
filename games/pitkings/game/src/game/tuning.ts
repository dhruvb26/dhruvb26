/** The practice room's sliders. Each one reads and writes a single live number in the rules. */
import { CHARACTERS, RULES } from "./rules";
import type { Character } from "./types";

type TunableStat = "speed" | "weight" | "holdAt" | "chargeTime";

export interface TuningSlider {
	label: string;
	unit: string;
	min: number;
	max: number;
	step: number;
	get(character: Character): number;
	set(character: Character, value: number): void;
	isRelevant(character: Character): boolean;
}

function statSlider(
	stat: TunableStat,
	range: Pick<TuningSlider, "label" | "unit" | "min" | "max" | "step">,
	isRelevant: TuningSlider["isRelevant"] = () => true,
): TuningSlider {
	return {
		...range,
		get: (character) => character[stat],
		set: (character, value) => {
			character[stat] = value;
		},
		isRelevant,
	};
}

export const TUNING_SLIDERS: TuningSlider[] = [
	statSlider("speed", { label: "Move speed", unit: " m/s", min: 2, max: 10, step: 0.2 }),
	statSlider("weight", { label: "Weight", unit: "x", min: 0.5, max: 2, step: 0.05 }),
	statSlider("holdAt", { label: "Tap becomes hold", unit: " s", min: 0.1, max: 0.6, step: 0.02 }),
	statSlider(
		"chargeTime",
		{ label: "Full charge", unit: " s", min: 0.3, max: 2, step: 0.1 },
		(character) => character.rootedWhileCharging,
	),
	{
		label: "Knockback friction",
		unit: "",
		min: 1,
		max: 6,
		step: 0.2,
		get: () => RULES.knockbackDecay,
		set: (_, value) => {
			RULES.knockbackDecay = value;
		},
		isRelevant: () => true,
	},
];

const defaultDecay = RULES.knockbackDecay;
const defaultStats = Object.values(CHARACTERS).map((character) => {
	const { speed, weight, holdAt, chargeTime } = character;
	return { character, stats: { speed, weight, holdAt, chargeTime } };
});

export function restoreDefaultTuning(): void {
	RULES.knockbackDecay = defaultDecay;
	for (const { character, stats } of defaultStats) Object.assign(character, stats);
}
