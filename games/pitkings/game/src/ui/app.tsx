import { useEffect, useRef } from "react";
import { NARROW_SCREEN, useGameStore } from "../store";
import { EndScreen } from "./end-screen";
import { FighterSelect } from "./fighter-select";
import { MatchHud } from "./match-hud";
import { PauseScreen } from "./pause-screen";
import { PracticeRoom } from "./practice-room";
import { SettingsScreen } from "./settings-screen";
import { StartScreen } from "./start-screen";
import { TouchControls } from "./touch-controls";
import { useGame, useSyncGame } from "./use-game";
import { useMediaQuery } from "./use-media-query";

export function App() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const game = useGame(canvas);
	useSyncGame(game, useMediaQuery(NARROW_SCREEN));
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
			{game && isPlaying && touch && <TouchControls controls={game.controls} />}
			{game && isPlaying && practice && <PracticeRoom game={game} />}
			{screen === "start" && <StartScreen />}
			{screen === "select" && <FighterSelect />}
			{screen === "paused" && <PauseScreen />}
			{screen === "ended" && <EndScreen />}
			{screen === "settings" && <SettingsScreen />}
		</>
	);
}
