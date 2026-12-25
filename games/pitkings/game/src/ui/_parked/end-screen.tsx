import { MenuList } from "./menu-list";
import { Panel } from "./panel";
import { useGameStore } from "./store";

export function EndScreen() {
	const { result, startMatch, goToStart } = useGameStore();
	if (!result) return null;
	const { won, livesLeft } = result;
	const lives = livesLeft === 1 ? "1 life" : `${livesLeft} lives`;
	const actions = { rematch: () => startMatch(), menu: goToStart };
	return (
		<Panel
			title="rimfall / match over"
			keys={[
				["↑↓", "choose"],
				["enter", "confirm"],
				["esc", "main menu"],
			]}
		>
			<h1>{won ? "You win" : "You fell"}</h1>
			<p className="lede">
				{won ? `You hold the sand with ${lives} left.` : `Your rival had ${lives} left.`}
			</p>
			<MenuList
				label="What next"
				items={[
					{ id: "rematch", label: "Rematch", detail: "straight back in" },
					{ id: "menu", label: "Main menu", detail: "practice, settings" },
				]}
				onChoose={(id: keyof typeof actions) => actions[id]()}
				onBack={goToStart}
			/>
		</Panel>
	);
}
