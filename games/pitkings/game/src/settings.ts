/** The player's preferences, saved on this device. */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { GameOptions } from "./game/game";

export interface Settings {
	stickSide: "left" | "right";
	/** 1 to 10. */
	buttonSize: number;
	holdToCharge: boolean;
	vibration: boolean;
	/** 0 to 10. Nothing plays yet: v0.1 has no sound. */
	music: number;
	effects: number;
	pixelScale: GameOptions["pixelScale"];
	camera: GameOptions["camera"];
	screenShake: boolean;
	reduceFlashes: boolean;
}

const DEFAULTS: Settings = {
	stickSide: "left",
	buttonSize: 5,
	holdToCharge: true,
	vibration: true,
	music: 6,
	effects: 8,
	pixelScale: "auto",
	camera: "normal",
	screenShake: true,
	reduceFlashes: false,
};

interface SettingsStore extends Settings {
	change: (changes: Partial<Settings>) => void;
	reset: () => void;
}

export const useSettings = create<SettingsStore>()(
	persist(
		(set) => ({
			...DEFAULTS,
			change: (changes) => set(changes),
			reset: () => set(DEFAULTS),
		}),
		{ name: "rimfall-settings", version: 1 },
	),
);

export const gameOptions = (settings: Settings): GameOptions => ({
	holdToCharge: settings.holdToCharge,
	vibration: settings.vibration,
	pixelScale: settings.pixelScale,
	camera: settings.camera,
	screenShake: settings.screenShake,
	reduceFlashes: settings.reduceFlashes,
});
