/** A terminal-style list: a block cursor, arrow keys or WASD, enter to choose, escape to go back. */
import { useEffect, useRef, useState } from "react";

export interface MenuItem<Id extends string> {
	id: Id;
	label: string;
	detail: string;
}

interface MenuListProps<Id extends string> {
	label: string;
	items: MenuItem<Id>[];
	initial?: Id;
	onHighlight?: (id: Id) => void;
	onChoose: (id: Id) => void;
	onBack?: () => void;
	/** Touch devices: the first tap only moves the cursor, a second one confirms. */
	confirmTwice?: boolean;
}

const PREVIOUS = ["ArrowUp", "KeyW", "ArrowLeft", "KeyA"];
const NEXT = ["ArrowDown", "KeyS", "ArrowRight", "KeyD"];
const CONFIRM = ["Enter", "NumpadEnter", "Space"];

export function MenuList<Id extends string>(props: MenuListProps<Id>) {
	const { label, items, initial, onHighlight, onChoose, confirmTwice } = props;
	const [selected, setSelected] = useState(() =>
		Math.max(
			0,
			items.findIndex(({ id }) => id === initial),
		),
	);
	const highlight = (index: number) => {
		setSelected(index);
		onHighlight?.(items[index].id);
	};

	// The listener lives as long as the list and always sees the latest props.
	const onKey = useRef<(event: KeyboardEvent) => void>(() => undefined);
	onKey.current = (event) => {
		const move = PREVIOUS.includes(event.code) ? -1 : NEXT.includes(event.code) ? 1 : 0;
		const confirms = CONFIRM.includes(event.code);
		if (move) highlight((selected + move + items.length) % items.length);
		if (confirms && !event.repeat) onChoose(items[selected].id);
		if (move || confirms) event.preventDefault();
		if (event.code === "Escape") props.onBack?.();
	};
	useEffect(() => {
		const listener = (event: KeyboardEvent) => onKey.current(event);
		window.addEventListener("keydown", listener);
		return () => window.removeEventListener("keydown", listener);
	}, []);

	return (
		<ul className="menu-list" aria-label={label}>
			{items.map(({ id, label: name, detail }, index) => {
				const isSelected = index === selected;
				return (
					<li key={id}>
						<button
							type="button"
							className="menu-row"
							data-id={id}
							aria-current={isSelected || undefined}
							onPointerEnter={(event) => event.pointerType === "mouse" && highlight(index)}
							onFocus={(event) => event.target.matches(":focus-visible") && highlight(index)}
							onClick={() => (isSelected || !confirmTwice ? onChoose(id) : highlight(index))}
						>
							<span className="menu-cursor" aria-hidden />
							<span className="menu-label">{name}</span>
							<span className="menu-detail">{detail}</span>
						</button>
					</li>
				);
			})}
		</ul>
	);
}
