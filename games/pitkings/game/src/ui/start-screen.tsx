import { useGameStore } from "../store";
import { CrownMark } from "./crown-mark";
import { MenuList } from "./menu-list";
import { Panel } from "./panel";

const KEYBOARD_CONTROLS = [
	["Move", "W A S D or arrows"],
	["A", "J or Z, tap or hold"],
	["B", "K or X"],
];
const TOUCH_CONTROLS = [
	["Move", "stick"],
	["A", "tap or hold"],
	["B", "tap"],
];

export function StartScreen() {
	const { touch, chooseFighter, openSettings } = useGameStore();
	const controls = touch ? TOUCH_CONTROLS : KEYBOARD_CONTROLS;
	return (
		<Panel
			title="v0.1"
			hints={
				touch
					? [["tap", "to choose"]]
					: [
							["↑↓", "choose"],
							["enter", "confirm"],
						]
			}
		>
			<header className="brand">
				<CrownMark />
				<h1>Pitkings</h1>
			</header>
			<p className="lede">
				Last one on the sand wins. Three lives each. The more hits you have taken, the further you
				fly.
			</p>
			<MenuList
				label="Main menu"
				items={[
					{ id: "fight", label: "Fight", detail: "one match against the bot" },
					{ id: "practice", label: "Practice", detail: "still target, live tuning" },
					{ id: "settings", label: "Settings", detail: "controls, sound, display" },
				]}
				onChoose={(id: "fight" | "practice" | "settings") =>
					id === "settings" ? openSettings() : chooseFighter(id === "practice")
				}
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
