import { CHARACTERS } from "../game/rules";
import { useGameStore } from "../store";
import { MenuList } from "./menu-list";
import { Panel } from "./panel";

export function EndScreen() {
	const { result, touch, startMatch, chooseFighter, goToStart } = useGameStore();
	if (!result) return null;
	const { won, winner, livesLeft } = result;
	const { name } = CHARACTERS[winner];
	const lives = livesLeft === 1 ? "1 life" : `${livesLeft} lives`;
	const actions = {
		rematch: () => startMatch(),
		change: () => chooseFighter(false),
		menu: goToStart,
	};
	return (
		<Panel
			title="Match over"
			hints={
				touch
					? [["tap", "to choose"]]
					: [
							["↑↓", "choose"],
							["enter", "confirm"],
							["esc", "change fighter"],
						]
			}
		>
			<h1>{won ? "Pit king!" : "Ring out"}</h1>
			<p className="lede">
				{won
					? `${name} holds the sand with ${lives} left.`
					: `${name} sent you into the pit with ${lives} left. Run it back?`}
			</p>
			<MenuList
				label="What next"
				items={[
					{ id: "rematch", label: "Rematch", detail: "same fighters" },
					{ id: "change", label: "Change fighter", detail: "pick again" },
					{ id: "menu", label: "Main menu", detail: "" },
				]}
				onChoose={(id: keyof typeof actions) => actions[id]()}
				onBack={() => chooseFighter(false)}
			/>
		</Panel>
	);
}
