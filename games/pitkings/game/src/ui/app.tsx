import { useEffect, useRef } from "react";
import { type Settings, useSettings } from "../settings";
import { TouchControls } from "./touch-controls";
import { useGame } from "./use-game";
import { useTouch } from "./use-touch";

const MATCH = { practice: false, rivalMode: "spar" } as const;

/** Just the fight: it starts with the page and starts over whenever somebody has won. */
export function App() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const game = useGame(canvas);
	const touch = useTouch();
	useCameraChoice();

	useEffect(() => {
		if (!game) return;
		game.setInsets({ top: 0, right: 0, bottom: 0 });
		game.onMatchEnd = () => game.startMatch(MATCH);
		game.startMatch(MATCH);
	}, [game]);

	return (
		<>
			<canvas ref={canvas} className="stage" />
			{game && touch && <TouchControls game={game} />}
		</>
	);
}

const CAMERA_KEYS: Record<string, Settings["camera"]> = {
	Digit1: "close",
	Digit2: "normal",
	Digit3: "wide",
};

/** Keys 1, 2 and 3 step the camera back, and so does `?cam=wide`. The choice is remembered. */
function useCameraChoice(): void {
	const change = useSettings((settings) => settings.change);
	useEffect(() => {
		const wanted = new URLSearchParams(window.location.search).get("cam");
		const camera = Object.values(CAMERA_KEYS).find((name) => name === wanted);
		if (camera) change({ camera });
		const onKey = ({ code, ctrlKey, metaKey, altKey }: KeyboardEvent) => {
			const chosen = CAMERA_KEYS[code];
			if (chosen && !ctrlKey && !metaKey && !altKey) change({ camera: chosen });
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [change]);
}
