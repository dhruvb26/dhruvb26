import type { Game } from "../../game/game";
import { RULES } from "../../game/rules";
import type { Fighter } from "../../game/types";
import { usePolled } from "../use-polled";
import { SuperMeter } from "./super-meter";

/** Damage from which the number is shown inverted: one good hit may end it. */
const DANGER = 80;

interface Standing {
	name: string;
	lives: number;
	damage: number;
	special: number;
}

const readStanding = ({ slot, char, stocks, dmg, special }: Fighter): Standing => ({
	// Both are the same fighter, so the rival goes by what they are.
	name: slot === 0 ? char.name : "Rival",
	lives: stocks,
	damage: Math.round(dmg),
	special,
});

interface StatusBarProps {
	game: Game;
	/** Touch devices have no escape key: the clock becomes the pause button. */
	onPause?: () => void;
}

/** Name, lives, damage and super meter of both fighters, with the match clock between them. */
export function StatusBar({ game, onPause }: StatusBarProps) {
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
			{onPause ? (
				<button type="button" className="status-pause" onClick={onPause}>
					<time>{clock}</time>
					Pause
				</button>
			) : (
				<time>{clock}</time>
			)}
			<Player side="rival" {...rival} />
		</div>
	);
}

function Player({ side, name, lives, damage, special }: Standing & { side: "you" | "rival" }) {
	const dots = "●".repeat(lives) + "○".repeat(Math.max(0, RULES.stocks - lives));
	return (
		<div className="status-player" data-side={side}>
			<div className="status-line">
				<i />
				<span>{name}</span>
				<span className="status-lives" role="img" aria-label={`${lives} lives`}>
					{dots}
				</span>
				<b data-danger={damage >= DANGER || undefined}>{damage}%</b>
			</div>
			<SuperMeter amount={special} />
		</div>
	);
}
