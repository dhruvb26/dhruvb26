import { useEffect, useRef } from "react";
import type { Game } from "../game/game";
import type { Settings } from "../settings";
import { Preview } from "./preview/preview";
import { TouchControls } from "./touch-controls";
import { useGame } from "./use-game";
import { usePreviewMode } from "./use-preview-mode";
import { useTouch } from "./use-touch";

/**
 * Just the fight: it starts with the page and starts over whenever somebody has won. `?preview`,
 * Tab or P puts the character preview on the same stage, and the match waits.
 */
export function App() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const game = useGame(canvas);
	const touch = useTouch();
	const [isPreview, setPreview] = usePreviewMode();
	useCameraChoice(game, !isPreview);

	return (
		<>
			<canvas ref={canvas} className="stage" />
			{game && isPreview && <Preview game={game} touch={touch} onLeave={() => setPreview(false)} />}
			{game && touch && !isPreview && <TouchControls game={game} />}
			{game && !isPreview && (
				<button type="button" className="open-preview" onClick={() => setPreview(true)}>
					Preview character
				</button>
			)}
		</>
	);
}

const CAMERA_KEYS: Record<string, Settings["camera"]> = {
	Digit1: "close",
	Digit2: "normal",
	Digit3: "wide",
};
const SAVED_CAMERA = "rimfall-camera";

const isCamera = (name: string | null): name is Settings["camera"] =>
	Object.values<string | null>(CAMERA_KEYS).includes(name);

/** Keys 1, 2 and 3 step the camera back, and so does `?cam=wide`. The choice is remembered. */
function useCameraChoice(game: Game | null, hasKeys: boolean): void {
	useEffect(() => {
		const asked = new URLSearchParams(window.location.search).get("cam");
		const camera = asked ?? localStorage.getItem(SAVED_CAMERA);
		if (isCamera(camera)) game?.setCamera(camera);
	}, [game]);

	useEffect(() => {
		if (!hasKeys) return;
		const onKey = ({ code, ctrlKey, metaKey, altKey }: KeyboardEvent) => {
			const camera = CAMERA_KEYS[code];
			if (!camera || ctrlKey || metaKey || altKey) return;
			game?.setCamera(camera);
			localStorage.setItem(SAVED_CAMERA, camera);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [game, hasKeys]);
}
