import { useEffect } from "react";
import type { Game } from "../../game/game";
import { useSettings } from "../../settings";
import { measureInsets, NO_INSETS } from "./hud-insets";
import { showsDemo, useGameStore } from "./store";

/** Keep the running game in step with the screen the interface is showing. */
export function useSyncGame(game: Game | null): void {
	const { screen, matchId, practice, rivalMode, tuningOpen, touch } = useGameStore();
	const showsMenu = useGameStore(showsDemo);
	const buttonSize = useSettings((settings) => settings.buttonSize);

	useEffect(() => {
		if (game) game.onMatchEnd = useGameStore.getState().finishMatch;
	}, [game]);

	useEffect(() => {
		if (!game) return;
		if (showsMenu || matchId === 0) {
			game.startDemo();
			return;
		}
		// matchId is the trigger; the rest of the setup is read as it stands at that moment.
		const setup = useGameStore.getState();
		game.startMatch({
			practice: setup.practice,
			rivalMode: setup.practice ? setup.rivalMode : "spar",
		});
	}, [game, showsMenu, matchId]);

	useEffect(() => {
		if (game && practice) game.world.rivalMode = rivalMode;
	}, [game, practice, rivalMode]);

	// The settings screen covers everything and runs its own preview.
	const isHeld = screen === "paused" || screen === "settings";
	useEffect(() => game?.setPaused(isHeld), [game, isHeld]);

	// Pausing takes the controls away but keeps the framing, so the picture holds still.
	// biome-ignore lint/correctness/useExhaustiveDependencies: these are what moves or resizes the parts being measured
	useEffect(() => {
		if (!game) return;
		if (showsMenu) game.setInsets(NO_INSETS);
		if (screen !== "playing") return;
		const measure = () => game.setInsets(measureInsets());
		measure();
		window.addEventListener("resize", measure);
		return () => window.removeEventListener("resize", measure);
	}, [game, showsMenu, screen, practice, tuningOpen, touch, buttonSize]);
}
