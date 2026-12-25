import { useGameStore } from "../store";
import { MenuList } from "./menu-list";
import { Panel } from "./panel";

export function PauseScreen() {
	const { touch, practice, resume, openSettings, startMatch, goToStart } = useGameStore();
	const actions = {
		resume,
		settings: openSettings,
		restart: () => startMatch(),
		leave: goToStart,
	};
	return (
		<Panel
			title={practice ? "Practice" : "Match"}
			hints={
				touch
					? [["tap", "to choose"]]
					: [
							["↑↓", "choose"],
							["enter", "confirm"],
							["esc", "resume"],
						]
			}
		>
			<h1>Paused</h1>
			<MenuList
				label="Paused"
				items={[
					{ id: "resume", label: "Resume", detail: "back to the fight" },
					{ id: "settings", label: "Settings", detail: "controls, sound, display" },
					{ id: "restart", label: "Restart", detail: "same fighters" },
					{ id: "leave", label: "Main menu", detail: "leave this match" },
				]}
				onChoose={(id: keyof typeof actions) => actions[id]()}
				onBack={resume}
			/>
		</Panel>
	);
}
