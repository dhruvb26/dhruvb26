/** What an arena is made of. A new one is a folder with one of these, listed in registry.ts. */
import type { Frame } from "../render/frame";
import type { Vec } from "../types";
import type { Metres } from "../vocab";

export interface Arena {
	name: string;
	/** Solid cover that stops bodies and shots. */
	column: Vec & { radius: Metres };
	/** What the light there does to a sprite. */
	light(picture: HTMLCanvasElement): HTMLCanvasElement;
	load(): Promise<ArenaArt>;
}

/** The arena's pictures, drawn back to front in this order. */
export interface ArenaArt {
	/** The platform picture's size, and where the platform's middle is in it. */
	stage: { width: number; height: number; centreX: number; centreY: number };
	/** Painted sky above the platform's middle, in logical pixels. */
	skyHeight: number;
	/** The platform again in soft and in deep shadow, lined up with it. */
	shade: HTMLCanvasElement;
	night: HTMLCanvasElement;
	/** The column's sprite and the point in it that stands on the ground. */
	column: { sprite: HTMLCanvasElement; footX: number; footY: number };
	drawSurroundings(frame: Frame): void;
	drawPlatform(frame: Frame): void;
	/** What hides whoever has fallen off the front. */
	drawForeground(frame: Frame): void;
	drawShadows(frame: Frame): void;
	/** On top of everyone: dust, birds, weather. */
	drawAir(frame: Frame): void;
}
