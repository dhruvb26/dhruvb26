import type { Game } from "../../game/game";
import type { MoveKind } from "../../game/types";
import { isSuperReady } from "../touch-controls";
import { usePolled } from "../use-polled";
import { StatusBar } from "./status-bar";
import { useGameStore } from "./store";

const CAPTION_TIME = 1.5;

export function MatchHud({ game }: { game: Game }) {
	const { screen, touch, pause } = useGameStore();
	const isPlaying = screen === "playing";
	return (
		<div className="match-hud">
			<StatusBar game={game} onPause={touch && isPlaying ? pause : undefined} />
			{isPlaying && <Caption game={game} touch={touch} />}
		</div>
	);
}

/**
 * What the player's last move was called and what it does. With a full meter and nothing else to
 * say, it names the key that calls the dragon; on touch the lit S button already does.
 */
function Caption({ game, touch }: { game: Game; touch: boolean }) {
	const kind = usePolled((): MoveKind | null => {
		const { fighters, time } = game.world;
		const [player] = fighters;
		if (player.lastMove && time - player.lastMove.at < CAPTION_TIME) return player.lastMove.kind;
		return isSuperReady(player) && !touch ? "special" : null;
	}, 80);
	if (!kind) return null;
	const { button, title, caption } = game.world.fighters[0].char.moves[kind];
	const specialKey = touch ? "S" : "E";
	return (
		<p className="caption">
			<b data-button={button}>{kind === "special" ? specialKey : button}</b>
			<strong>{title}</strong> <span>{caption}</span>
		</p>
	);
}
