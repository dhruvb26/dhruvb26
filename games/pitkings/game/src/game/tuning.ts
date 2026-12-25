/** The practice room's sliders. Each one reads and writes a single live number in the rules. */
import { RULES, VYRE } from "./rules";

export interface TuningSlider {
	label: string;
	unit: string;
	min: number;
	max: number;
	step: number;
	get(): number;
	set(value: number): void;
}

/** Both fighters share these numbers, so a change is always fair. */
const statSlider = (
	stat: "speed" | "weight" | "holdAt",
	range: Pick<TuningSlider, "label" | "unit" | "min" | "max" | "step">,
): TuningSlider => ({
	...range,
	get: () => VYRE[stat],
	set: (value) => {
		VYRE[stat] = value;
	},
});

const dragonSlider = (
	stat: "speed" | "windUp",
	range: Pick<TuningSlider, "label" | "unit" | "min" | "max" | "step">,
): TuningSlider => ({
	...range,
	get: () => VYRE.moves.special[stat],
	set: (value) => {
		VYRE.moves.special[stat] = value;
	},
});

export const TUNING_SLIDERS: TuningSlider[] = [
	statSlider("speed", { label: "Move speed", unit: " m/s", min: 2, max: 10, step: 0.2 }),
	statSlider("weight", { label: "Weight", unit: "x", min: 0.5, max: 2, step: 0.05 }),
	statSlider("holdAt", { label: "Tap becomes hold", unit: " s", min: 0.1, max: 0.6, step: 0.02 }),
	{
		label: "Knockback friction",
		unit: "",
		min: 1,
		max: 6,
		step: 0.2,
		get: () => RULES.knockbackDecay,
		set: (value) => {
			RULES.knockbackDecay = value;
		},
	},
	dragonSlider("speed", { label: "Dragon speed", unit: " m/s", min: 6, max: 24, step: 1 }),
	dragonSlider("windUp", { label: "Dragon warning", unit: " s", min: 0.3, max: 1.5, step: 0.05 }),
];

const defaults = TUNING_SLIDERS.map((slider) => slider.get());

export function restoreDefaultTuning(): void {
	TUNING_SLIDERS.forEach((slider, i) => {
		slider.set(defaults[i]);
	});
}
