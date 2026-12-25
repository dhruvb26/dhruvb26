import { MenuList } from "./menu-list";
import { Panel } from "./panel";
import { RimMark } from "./rim-mark";
import { useGameStore } from "./store";

const KEYBOARD_CONTROLS = [
	["Move", "WASD or arrows"],
	["A", "J, tap or hold"],
	["B", "K"],
	["Dragon", "E, when the meter is full"],
];
const TOUCH_CONTROLS = [
	["Move", "stick"],
	["A", "tap or hold"],
	["B", "tap"],
	["S", "dragon, when full"],
];

export function StartScreen() {
	const { touch, startMatch, openSettings } = useGameStore();
	const controls = touch ? TOUCH_CONTROLS : KEYBOARD_CONTROLS;
	const actions = {
		play: () => startMatch(false),
		practice: () => startMatch(true),
		settings: openSettings,
	};
	return (
		<Panel
			title="v0.1"
			keys={[
				["↑↓", "choose"],
				["enter", "confirm"],
			]}
		>
			<header className="brand">
				<RimMark />
				<h1>Rimfall</h1>
			</header>
			<p className="lede">
				Last one on the sand wins. Three lives each. The more hits you have taken, the further you
				fly.
			</p>
			<MenuList
				label="Main menu"
				items={[
					{ id: "play", label: "Play", detail: "one match against the bot" },
					{ id: "practice", label: "Practice", detail: "still target, live tuning" },
					{ id: "settings", label: "Settings", detail: "controls, sound, display" },
				]}
				onChoose={(id: keyof typeof actions) => actions[id]()}
			/>
			<dl className="controls">
				{controls.map(([control, how]) => (
					<div key={control}>
						<dt>{control}</dt>
						<dd>{how}</dd>
					</div>
				))}
			</dl>
		</Panel>
	);
}
