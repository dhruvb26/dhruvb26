import { useEffect, useRef } from "react";
import { TouchControls } from "../touch-controls";
import { useGame } from "../use-game";
import { EndScreen } from "./end-screen";
import { MatchHud } from "./match-hud";
import { PauseScreen } from "./pause-screen";
import { PracticeRoom } from "./practice-room";
import { SettingsScreen } from "./settings-screen";
import { StartScreen } from "./start-screen";
import { useGameStore } from "./store";
import "./styles/controls.css";
import "./styles/menu.css";
import "./styles/hud.css";
import "./styles/practice.css";
import "./styles/settings.css";
import { useSyncGame } from "./use-sync-game";

/** The full interface: menus, status bar, settings, practice room. Not shown at present. */
export default function Interface() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const game = useGame(canvas);
	useSyncGame(game);
	const { screen, practice, touch, enableTouch, pause } = useGameStore();
	const isPlaying = screen === "playing";
	const showsMatch = isPlaying || screen === "paused" || screen === "ended";

	useEffect(() => {
		window.addEventListener("touchstart", enableTouch, { once: true });
		return () => window.removeEventListener("touchstart", enableTouch);
	}, [enableTouch]);

	// Menus handle escape themselves.
	useEffect(() => {
		if (!isPlaying) return;
		const onKey = (event: KeyboardEvent) => {
			if (event.code === "Escape") pause();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [isPlaying, pause]);

	return (
		<>
			<canvas ref={canvas} className="stage" />
			{game && showsMatch && <MatchHud game={game} />}
			{game && isPlaying && touch && <TouchControls game={game} />}
			{game && isPlaying && practice && <PracticeRoom game={game} />}
			{screen === "start" && <StartScreen />}
			{screen === "paused" && <PauseScreen />}
			{screen === "ended" && <EndScreen />}
			{screen === "settings" && <SettingsScreen />}
		</>
	);
}
