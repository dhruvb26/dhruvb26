import type { ReactNode } from "react";

interface RowProps {
	title: string;
	note: ReactNode;
	isSelected: boolean;
	onPick: () => void;
}

/** One line of a list. The chosen one is a solid block with a `>`. */
export const Row = ({ title, note, isSelected, onPick }: RowProps) => (
	<button type="button" className="row" aria-pressed={isSelected} onClick={onPick}>
		<span className="row-mark">{isSelected ? ">" : ""}</span>
		<span className="row-title">{title}</span>
		<span className="row-note">{note}</span>
	</button>
);

interface ChoiceProps<Value> {
	label: string;
	options: readonly { value: Value; label: string }[];
	value: Value;
	onPick: (value: Value) => void;
}

/** A setting with a few answers side by side. */
export const Choice = <Value extends string | number | boolean>(props: ChoiceProps<Value>) => (
	<fieldset className="choice">
		<legend>{props.label}</legend>
		<div className="choice-options">
			{props.options.map(({ value, label }) => (
				<button
					key={label}
					type="button"
					aria-pressed={value === props.value}
					onClick={() => props.onPick(value)}
				>
					{label}
				</button>
			))}
		</div>
	</fieldset>
);

export const OFF_ON = [
	{ value: false, label: "Off" },
	{ value: true, label: "On" },
] as const;
