/** Which screen is up and how the next match is set up. Never holds per-frame game state. */
import { create } from "zustand";
import type { MatchResult } from "./game/game";
import type { CharacterId, RivalMode } from "./game/types";

export type Screen = "start" | "select" | "playing" | "paused" | "ended" | "settings";

interface GameStore {
	screen: Screen;
	player: CharacterId;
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

	chooseFighter: (practice: boolean) => void;
	startMatch: (player?: CharacterId) => void;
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

/** Below this width the tuning panel would cover the fight, so it starts closed. */
export const NARROW_SCREEN = "(max-width: 760px)";

export const useGameStore = create<GameStore>((set, get) => ({
	screen: "start",
	player: "minar",
	practice: false,
	rivalMode: "still",
	matchId: 0,
	result: null,
	tuningOpen: false,
	settingsFrom: "start",
	touch: window.matchMedia("(pointer: coarse)").matches,

	chooseFighter: (practice) =>
		set({
			screen: "select",
			practice,
			tuningOpen: practice && !window.matchMedia(NARROW_SCREEN).matches,
		}),
	startMatch: (player = get().player) =>
		set({ screen: "playing", player, result: null, matchId: get().matchId + 1 }),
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

/** The main menus sit on top of two bots sparring instead of a match. */
export function showsDemo({ screen, settingsFrom }: GameStore): boolean {
	const under = screen === "settings" ? settingsFrom : screen;
	return under === "start" || under === "select";
}
