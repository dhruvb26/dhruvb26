import { useEffect, useRef, useState } from "react";
import { Game } from "../../game/game";
import { gameOptions, useSettings } from "../../settings";
import { TouchControls } from "../touch-controls";
import { NO_INSETS } from "./hud-insets";
import { StatusBar } from "./status-bar";

/** The real game in miniature: two bots sparring with the current settings applied. */
export function SettingsPreview({ about }: { about: string }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const [game, setGame] = useState<Game | null>(null);
	const settings = useSettings();

	useEffect(() => {
		if (!canvas.current) return;
		const preview = new Game(canvas.current, { preview: true });
		preview.setInsets(NO_INSETS);
		setGame(preview);
		return () => preview.destroy();
	}, []);
	useEffect(() => game?.setOptions(gameOptions(settings)), [game, settings]);

	return (
		<aside className="settings-preview">
			<h2>Preview</h2>
			<div className="preview-stage">
				<canvas ref={canvas} />
				{game && <TouchControls game={game} isPreview />}
			</div>
			{game && <StatusBar game={game} />}
			<p>{about}</p>
		</aside>
	);
}
