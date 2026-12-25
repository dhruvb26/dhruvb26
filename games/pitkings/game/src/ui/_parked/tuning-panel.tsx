/** Live tuning. Every slider writes straight into the rules the running match is using. */
import { type CSSProperties, useReducer } from "react";
import { resetFighter } from "../../game/engine/world";
import type { Game } from "../../game/game";
import { restoreDefaultTuning, TUNING_SLIDERS } from "../../game/tuning";
import type { RivalMode } from "../../game/types";
import { usePolled } from "../use-polled";
import { useGameStore } from "./store";

const RIVAL_MODES: [RivalMode, string][] = [
	["still", "Stands still"],
	["spar", "Fights back"],
];

export function TuningPanel({ game }: { game: Game }) {
	const { rivalMode, setRivalMode } = useGameStore();
	// The rules are plain objects, so ask for a redraw after changing one.
	const [, refresh] = useReducer((count: number) => count + 1, 0);
	return (
		<aside className="tuning" aria-label="Tuning">
			<fieldset className="choice">
				<legend>Rival</legend>
				{RIVAL_MODES.map(([mode, label]) => (
					<button
						key={mode}
						type="button"
						data-id={mode}
						aria-pressed={mode === rivalMode}
						onClick={(event) => {
							setRivalMode(mode);
							event.currentTarget.blur(); // hand the keyboard back to the fight
						}}
					>
						{label}
					</button>
				))}
			</fieldset>
			{TUNING_SLIDERS.map((slider) => (
				<Slider
					key={slider.label}
					{...slider}
					value={slider.get()}
					onChange={(value) => {
						slider.set(value);
						refresh();
					}}
				/>
			))}
			<RivalDamage game={game} />
			<button
				type="button"
				className="button"
				onClick={(event) => {
					resetFighter(game.world.fighters[1]);
					event.currentTarget.blur();
				}}
			>
				Reset rival
			</button>
			<button
				type="button"
				className="button"
				onClick={(event) => {
					restoreDefaultTuning();
					refresh();
					event.currentTarget.blur();
				}}
			>
				Defaults
			</button>
			<p>Changes also apply to matches until you press Defaults.</p>
		</aside>
	);
}

/** The rival's damage changes with every hit, so this slider follows it. */
function RivalDamage({ game }: { game: Game }) {
	const step = 5;
	const max = 200;
	const read = () => Math.min(max, Math.round(game.world.fighters[1].dmg / step) * step);
	const damage = usePolled(read, 200);
	const [, refresh] = useReducer((count: number) => count + 1, 0);
	return (
		<Slider
			label="Rival damage"
			unit="%"
			min={0}
			max={max}
			step={step}
			value={Math.abs(read() - damage) >= step ? read() : damage}
			onChange={(value) => {
				game.world.fighters[1].dmg = value;
				refresh();
			}}
		/>
	);
}

interface SliderProps {
	label: string;
	unit: string;
	min: number;
	max: number;
	step: number;
	value: number;
	onChange: (value: number) => void;
}

function Slider({ label, unit, min, max, step, value, onChange }: SliderProps) {
	const fill = { "--fill": `${((value - min) / (max - min)) * 100}%` } as CSSProperties;
	return (
		<label className="slider">
			<span>{label}</span>
			<output>
				{value}
				{unit}
			</output>
			<input
				type="range"
				min={min}
				max={max}
				step={step}
				value={value}
				style={fill}
				onChange={(event) => onChange(event.target.valueAsNumber)}
			/>
		</label>
	);
}
