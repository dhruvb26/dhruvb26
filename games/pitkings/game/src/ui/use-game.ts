import { type RefObject, useEffect, useState } from "react";
import { Game } from "../game/game";
import type { Fighter } from "../game/types";
import { gameOptions, useSettings } from "../settings";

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

/** Create the game on a canvas for as long as the component is mounted, with the saved settings. */
export function useGame(canvasRef: RefObject<HTMLCanvasElement | null>): Game | null {
	const [game, setGame] = useState<Game | null>(null);

	useEffect(() => {
		if (!canvasRef.current) return;
		const created = new Game(canvasRef.current);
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

	const settings = useSettings();
	useEffect(() => game?.setOptions(gameOptions(settings)), [game, settings]);

	// The stylesheets read these two.
	const { buttonSize, reduceFlashes } = settings;
	useEffect(() => {
		const root = document.documentElement;
		root.style.setProperty("--button-scale", String(buttonScale(buttonSize)));
		root.toggleAttribute("data-calm", reduceFlashes);
	}, [buttonSize, reduceFlashes]);

	return game;
}

/** Button size 5 is the designed size; each step adds or removes 6%. */
const buttonScale = (size: number) => 0.7 + size * 0.06;
