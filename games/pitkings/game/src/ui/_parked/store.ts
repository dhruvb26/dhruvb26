/** Which screen is up and how the next match is set up. Never holds per-frame game state. */
import { create } from "zustand";
import type { MatchResult } from "../../game/game";
import type { RivalMode } from "../../game/types";

export type Screen = "start" | "playing" | "paused" | "ended" | "settings";

interface GameStore {
	screen: Screen;
	practice: boolean;
	rivalMode: RivalMode;
	/** Goes up by one for every match started, so a rematch counts as a change. */
	matchId: number;
	result: MatchResult | null;
	tuningOpen: boolean;
	/** Where the settings screen returns to. */
	settingsFrom: Screen;
	/** On-screen controls: on for touch devices, or from the first touch. */
	touch: boolean;

	/** Without an argument: the same kind of match as last time. */
	startMatch: (practice?: boolean) => void;
	finishMatch: (result: MatchResult) => void;
	goToStart: () => void;
	pause: () => void;
	resume: () => void;
	openSettings: () => void;
	closeSettings: () => void;
	setRivalMode: (rivalMode: RivalMode) => void;
	toggleTuning: () => void;
	enableTouch: () => void;
}

/** On screens this small the tuning panel would crowd the fight, so it starts closed. */
const SMALL_SCREEN = "(max-width: 760px), (max-height: 500px)";

export const useGameStore = create<GameStore>((set, get) => ({
	screen: "start",
	practice: false,
	rivalMode: "still",
	matchId: 0,
	result: null,
	tuningOpen: false,
	settingsFrom: "start",
	touch: window.matchMedia("(pointer: coarse)").matches,

	startMatch: (practice) =>
		set({
			screen: "playing",
			result: null,
			matchId: get().matchId + 1,
			...(practice !== undefined && {
				practice,
				tuningOpen: practice && !window.matchMedia(SMALL_SCREEN).matches,
			}),
		}),
	finishMatch: (result) => set({ screen: "ended", result }),
	goToStart: () => set({ screen: "start" }),
	pause: () => set({ screen: "paused" }),
	resume: () => set({ screen: "playing" }),
	openSettings: () => set({ screen: "settings", settingsFrom: get().screen }),
	closeSettings: () => set({ screen: get().settingsFrom }),
	setRivalMode: (rivalMode) => set({ rivalMode }),
	toggleTuning: () => set({ tuningOpen: !get().tuningOpen }),
	enableTouch: () => set({ touch: true }),
}));

/** The main menu sits on top of two bots sparring instead of a match. */
export function showsDemo({ screen, settingsFrom }: GameStore): boolean {
	const under = screen === "settings" ? settingsFrom : screen;
	return under === "start";
}
