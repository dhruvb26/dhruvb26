/** Live tuning. Every slider writes straight into the rules the running match is using. */
import { type CSSProperties, useReducer } from "react";
import { resetFighter } from "../game/engine/world";
import type { Game } from "../game/game";
import { CHARACTERS } from "../game/rules";
import { restoreDefaultTuning, TUNING_SLIDERS } from "../game/tuning";
import type { RivalMode } from "../game/types";
import { useGameStore } from "../store";
import { usePolled } from "./use-polled";

export function TuningPanel({ game }: { game: Game }) {
	const { player, rivalMode, startMatch, setRivalMode } = useGameStore();
	// The rules are plain objects, so ask for a redraw after changing one.
	const [, refresh] = useReducer((count: number) => count + 1, 0);
	const character = CHARACTERS[player];
	return (
		<aside className="tuning" aria-label="Tuning">
			<Choice
				title="You play"
				value={player}
				options={Object.values(CHARACTERS).map(({ id, name }) => [id, name])}
				onChange={startMatch}
			/>
			<Choice<RivalMode>
				title="Rival"
				value={rivalMode}
				options={[
					["still", "Stands still"],
					["spar", "Fights back"],
				]}
				onChange={setRivalMode}
			/>
			<fieldset>
				<legend>Feel</legend>
				{TUNING_SLIDERS.filter((slider) => slider.isRelevant(character)).map((slider) => (
					<Slider
						key={slider.label}
						{...slider}
						value={slider.get(character)}
						onChange={(value) => {
							slider.set(character, value);
							refresh();
						}}
					/>
				))}
				<RivalDamage game={game} />
			</fieldset>
			<div className="actions">
				<button
					type="button"
					className="button"
					onClick={() => resetFighter(game.world.fighters[1])}
				>
					Reset rival
				</button>
				<button
					type="button"
					className="button"
					onClick={() => {
						restoreDefaultTuning();
						refresh();
					}}
				>
					Defaults
				</button>
			</div>
			<p>Nobody loses lives here. Changes stay for real matches until you press Defaults.</p>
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

interface ChoiceProps<Value extends string> {
	title: string;
	value: Value;
	options: [Value, string][];
	onChange: (value: Value) => void;
}

function Choice<Value extends string>({ title, value, options, onChange }: ChoiceProps<Value>) {
	return (
		<fieldset>
			<legend>{title}</legend>
			<div className="choice">
				{options.map(([id, label]) => (
					<button
						key={id}
						type="button"
						data-id={id}
						aria-pressed={id === value}
						onClick={(event) => {
							onChange(id);
							event.currentTarget.blur();
						}}
					>
						{label}
					</button>
				))}
			</div>
		</fieldset>
	);
}
