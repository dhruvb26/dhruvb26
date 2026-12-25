import type { Game } from "../../game/game";
import { InputStrip } from "./input-strip";
import { useGameStore } from "./store";
import { TuningPanel } from "./tuning-panel";

/** Sandbox extras around a normal match: what your hands are doing, and the live rules. */
export function PracticeRoom({ game }: { game: Game }) {
	const { tuningOpen, toggleTuning, goToStart } = useGameStore();
	return (
		<>
			<div className="practice-bar">
				<InputStrip game={game} />
				<button
					type="button"
					className="button"
					aria-pressed={tuningOpen}
					onClick={(event) => {
						toggleTuning();
						event.currentTarget.blur(); // hand the keyboard back to the fight
					}}
				>
					Tune
				</button>
				<button type="button" className="button" onClick={goToStart}>
					Exit
				</button>
			</div>
			{tuningOpen && <TuningPanel game={game} />}
		</>
	);
}
