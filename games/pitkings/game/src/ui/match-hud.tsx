import type { Game } from "../game/game";
import { useGameStore } from "../store";
import { StatusBar } from "./status-bar";
import { usePolled } from "./use-polled";

const CAPTION_TIME = 1.5;

export function MatchHud({ game }: { game: Game }) {
	const { screen, touch, practice, pause } = useGameStore();
	return (
		<div className="match-hud">
			<StatusBar game={game} />
			{touch && screen === "playing" && !practice && (
				<button type="button" className="button pause-button" onClick={pause}>
					Pause
				</button>
			)}
			{screen === "playing" && <Caption game={game} />}
		</div>
	);
}

/** What the player's last move was called and what it does. */
function Caption({ game }: { game: Game }) {
	const kind = usePolled(() => {
		const { fighters, time } = game.world;
		const { lastMove } = fighters[0];
		return lastMove && time - lastMove.at < CAPTION_TIME ? lastMove.kind : null;
	}, 80);
	if (!kind) return null;
	const { button, title, caption } = game.world.fighters[0].char.moves[kind];
	return (
		<p className="caption">
			<b data-button={button}>{button}</b>
			<strong>{title}</strong> <span>{caption}</span>
		</p>
	);
}
