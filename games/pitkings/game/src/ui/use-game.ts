import { type RefObject, useEffect, useState } from "react";
import { Game } from "../game/game";
import type { Fighter } from "../game/types";
import { gameOptions, useSettings } from "../settings";
import { showsDemo, useGameStore } from "../store";

declare global {
	interface Window {
		/** Debug handle for the console and automated checks. */
		__game?: {
			readonly fighters: readonly Fighter[];
			readonly keys: Record<string, boolean>;
			readonly game: Game;
		};
	}
}

/** Create the game on a canvas for as long as the component is mounted. */
export function useGame(canvasRef: RefObject<HTMLCanvasElement | null>): Game | null {
	const [game, setGame] = useState<Game | null>(null);

	useEffect(() => {
		if (!canvasRef.current) return;
		const created = new Game(canvasRef.current);
		created.onMatchEnd = useGameStore.getState().finishMatch;
		window.__game = {
			get fighters() {
				return created.world.fighters;
			},
			keys: created.controls.keys,
			game: created,
		};
		setGame(created);
		return () => {
			created.destroy();
			window.__game = undefined;
		};
	}, [canvasRef]);

	return game;
}

/** Pixels the open tuning panel takes from the right on wide screens (see practice.css). */
const TUNING_PANEL_WIDTH = 284;

/** Keep the running game in step with the screen the interface is showing. */
export function useSyncGame(game: Game | null, isNarrow: boolean): void {
	const { screen, matchId, practice, rivalMode, tuningOpen } = useGameStore();
	const showsMenu = useGameStore(showsDemo);
	const settings = useSettings();

	useEffect(() => {
		if (!game) return;
		if (showsMenu || matchId === 0) {
			game.startDemo();
			return;
		}
		// matchId is the trigger; the rest of the setup is read as it stands at that moment.
		const setup = useGameStore.getState();
		game.startMatch({
			player: setup.player,
			practice: setup.practice,
			rivalMode: setup.practice ? setup.rivalMode : "spar",
		});
	}, [game, showsMenu, matchId]);

	useEffect(() => {
		if (game && practice) game.world.rivalMode = rivalMode;
	}, [game, practice, rivalMode]);

	useEffect(() => game?.setOptions(gameOptions(settings)), [game, settings]);

	// The settings screen covers everything and runs its own preview.
	const isHeld = screen === "paused" || screen === "settings";
	useEffect(() => game?.setPaused(isHeld), [game, isHeld]);

	const panelBeside = !showsMenu && screen !== "ended" && practice && tuningOpen && !isNarrow;
	useEffect(() => {
		game?.setInsetRight(panelBeside ? TUNING_PANEL_WIDTH : 0);
	}, [game, panelBeside]);
}
