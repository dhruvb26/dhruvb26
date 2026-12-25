import { MenuList } from "./menu-list";
import { Panel } from "./panel";
import { useGameStore } from "./store";

export function PauseScreen() {
	const { practice, resume, openSettings, startMatch, goToStart } = useGameStore();
	const actions = {
		resume,
		settings: openSettings,
		restart: () => startMatch(),
		leave: goToStart,
	};
	return (
		<Panel
			title={practice ? "rimfall / practice" : "rimfall / match"}
			keys={[
				["↑↓", "choose"],
				["enter", "confirm"],
				["esc", "resume"],
			]}
		>
			<h1>Paused</h1>
			<MenuList
				label="Paused"
				items={[
					{ id: "resume", label: "Resume", detail: "back to the fight" },
					{ id: "settings", label: "Settings", detail: "controls, sound, display" },
					{ id: "restart", label: "Restart", detail: "from the start" },
					{ id: "leave", label: "Main menu", detail: "leave the fight" },
				]}
				onChoose={(id: keyof typeof actions) => actions[id]()}
				onBack={resume}
			/>
		</Panel>
	);
}
