import { type RefObject, useEffect, useState } from "react";
import { Game } from "../game/game";
import type { Fighter } from "../game/types";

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
