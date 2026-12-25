import { type Settings, useSettings } from "../../settings";
import { Meter } from "./meter";
import {
	type ChoiceRow,
	chosenOption,
	type SettingRow,
	SLIDER_BLOCKS,
	type SliderRow,
} from "./setting-rows";

interface SettingControlProps {
	row: SettingRow;
	settings: Settings;
	nudge: (row: SettingRow, by: -1 | 1, wrap?: boolean) => void;
}

/** The inside of one settings row: label, control and value. */
export function SettingControl({ row, settings, nudge }: SettingControlProps) {
	if (row.kind === "slider") return <Slider row={row} level={settings[row.id]} />;
	if (row.kind === "choice") {
		return (
			<Choice row={row} label={row.options[chosenOption(row, settings)].label} nudge={nudge} />
		);
	}
	const isOn = settings[row.id];
	return (
		<button
			type="button"
			className="setting-row"
			role="switch"
			aria-checked={isOn}
			onClick={() => nudge(row, 1, true)}
		>
			<span>{row.label}</span>
			<span className="toggle" data-on={isOn || undefined} />
			<output>{isOn ? "on" : "off"}</output>
		</button>
	);
}

function Slider({ row, level }: { row: SliderRow; level: number }) {
	const change = useSettings((settings) => settings.change);
	return (
		<label className="setting-row">
			<span>{row.label}</span>
			<span className="setting-slider">
				<Meter amount={level / SLIDER_BLOCKS} blocks={SLIDER_BLOCKS} />
				<input
					type="range"
					min={0}
					max={SLIDER_BLOCKS}
					value={level}
					onChange={(event) => change({ [row.id]: Math.max(row.min, event.target.valueAsNumber) })}
				/>
			</span>
			<output>{level}</output>
		</label>
	);
}

/** Tapping the row steps forward; the arrows on either side step both ways. */
function Choice({
	row,
	label,
	nudge,
}: {
	row: ChoiceRow;
	label: string;
	nudge: SettingControlProps["nudge"];
}) {
	return (
		<div className="setting-row">
			<button
				type="button"
				className="setting-hit"
				aria-label={`${row.label}: ${label}`}
				onClick={() => nudge(row, 1)}
			/>
			<span>{row.label}</span>
			<span className="setting-choice">
				<button type="button" aria-label="Previous" onClick={() => nudge(row, -1)}>
					&lt;
				</button>
				<output>{label}</output>
				<button type="button" aria-label="Next" onClick={() => nudge(row, 1)}>
					&gt;
				</button>
			</span>
		</div>
	);
}
