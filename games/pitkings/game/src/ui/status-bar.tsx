import type { Game } from "../game/game";
import { RULES } from "../game/rules";
import type { Fighter } from "../game/types";
import { usePolled } from "./use-polled";

/** Damage from which the number turns to the accent colour: one good hit may end it. */
const DANGER = 80;

interface Standing {
	name: string;
	lives: number;
	damage: number;
}

const readStanding = ({ char, stocks, dmg }: Fighter): Standing => ({
	name: char.name,
	lives: stocks,
	damage: Math.round(dmg),
});

/** Name, lives and damage of both fighters, with the match clock between them. */
export function StatusBar({ game }: { game: Game }) {
	const { you, rival, clock } = usePolled(() => {
		const { fighters, clock: seconds } = game.world;
		return {
			you: readStanding(fighters[0]),
			rival: readStanding(fighters[1]),
			clock: `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`,
		};
	}, 80);
	return (
		<div className="status-bar">
			<Player side="you" {...you} />
			<time>{clock}</time>
			<Player side="rival" {...rival} />
		</div>
	);
}

function Player({ side, name, lives, damage }: Standing & { side: "you" | "rival" }) {
	const dots = "●".repeat(lives) + "○".repeat(Math.max(0, RULES.stocks - lives));
	return (
		<div className="status-player" data-side={side}>
			<i />
			<span>{name}</span>
			<span className="status-lives" role="img" aria-label={`${lives} lives`}>
				{dots}
			</span>
			<b data-danger={damage >= DANGER || undefined}>{damage}%</b>
		</div>
	);
}
