import type { ArenaArt } from "../arenas/define";
import { lerp } from "../engine/math";
import type { Hero, HeroEffects } from "../heroes/define";
import type { Fighter, Position, Shot, Vec, World } from "../types";
import { type Context2D, ellipseSpans } from "./canvas";
import { type ColorName, PALETTE } from "./palette";
import type { FighterSheet, FighterSheets } from "./sprites";
import { PLATFORM_SIZE, type PlacedView, project, SQUASH } from "./view";

/** A hero's sprites in both outfits, and what it draws around them. */
export interface HeroArt {
	sheets: FighterSheets;
	effects: HeroEffects;
}

/** Everything a drawing function needs for one frame. */
export interface Frame {
	context: Context2D;
	view: PlacedView;
	world: World;
	arena: ArenaArt;
	heroes: Map<Hero, HeroArt>;
	/** How far we are between the last two simulation steps, 0..1. */
	blend: number;
	/** Reduce flashes: no white flashes, no fast blinking. */
	calm: boolean;
}

export function effectsOf({ heroes }: Frame, { hero }: Fighter): HeroEffects {
	const art = heroes.get(hero);
	if (!art) throw new Error(`The art of ${hero.name} is not loaded`);
	return art.effects;
}

export function sheetOf({ heroes }: Frame, { hero, slot }: Fighter): FighterSheet {
	const art = heroes.get(hero);
	if (!art) throw new Error(`The art of ${hero.name} is not loaded`);
	return art.sheets[slot];
}

/** Paint a rectangle of palette colour, snapped to the pixel grid. */
export function dot(
	{ context }: Frame,
	x: number,
	y: number,
	width: number,
	height: number,
	color: ColorName,
): void {
	context.fillStyle = PALETTE[color];
	context.fillRect(Math.floor(x), Math.floor(y), width, height);
}

export const smoothFighter = ({ blend }: Frame, { previous, x, y, z }: Fighter): Position => ({
	x: lerp(previous.x, x, blend),
	y: lerp(previous.y, y, blend),
	z: lerp(previous.z, z, blend),
});

export const smoothShot = ({ blend }: Frame, { previous, x, y }: Shot): Vec => ({
	x: lerp(previous.x, x, blend),
	y: lerp(previous.y, y, blend),
});

export const toScreen = ({ view }: Frame, { x, y }: Vec, z = 0) => project(view, x, y, z);

/**
 * Shadow on the floor: show a circle of a darker copy of the picture. It
 * keeps hard pixel edges, and stops at the platform's edge. `radius` is in logical pixels.
 */
function floorPatch(
	frame: Frame,
	layer: HTMLCanvasElement,
	centreX: number,
	centreY: number,
	radius: number,
): void {
	const { stage } = frame.arena;
	const left = frame.view.centreX - stage.centreX;
	const top = frame.view.centreY - stage.centreY;
	ellipseSpans(centreX, centreY, radius, radius * SQUASH, (x, y, width) => {
		const row = Math.round(y - top);
		const down = (row - stage.centreY) / PLATFORM_SIZE.radiusY;
		const half = PLATFORM_SIZE.radiusX * Math.sqrt(Math.max(0, 1 - down ** 2));
		const from = Math.max(Math.round(x - left), Math.ceil(stage.centreX - half));
		const to = Math.min(Math.round(x - left) + width, Math.floor(stage.centreX + half));
		if (row < 0 || row >= stage.height || to <= from) return;
		frame.context.drawImage(layer, from, row, to - from, 1, from + left, y, to - from, 1);
	});
}

/** The small dark patch right under something standing on the sand, softer at its edge. */
export function contactShadow(frame: Frame, x: number, y: number, radius: number): void {
	floorPatch(frame, frame.arena.shade, x, y, radius);
	floorPatch(frame, frame.arena.night, x, y, radius * 0.62);
}

/** The one-colour outline of a circle on the ground. `keep` can cut gaps by angle or pixel index. */
export function pixelRing(
	{ context }: Frame,
	centreX: number,
	centreY: number,
	radius: number,
	color: ColorName,
	thickness = 1,
	keep: (angle: number, index: number) => boolean = () => true,
): void {
	context.fillStyle = PALETTE[color];
	const count = Math.ceil(radius * 6.4);
	for (let i = 0; i < count; i++) {
		const angle = (i / count) * Math.PI * 2;
		if (!keep(angle, i)) continue;
		const x = Math.round(centreX + Math.cos(angle) * radius) - (thickness >> 1);
		const y = Math.round(centreY + Math.sin(angle) * radius * SQUASH);
		context.fillRect(x, y, thickness, Math.max(1, thickness - 1));
	}
}
