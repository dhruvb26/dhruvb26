import { lerp } from "../engine/math";
import type { Fighter, Position, Shot, Vec, World } from "../types";
import type { Arena } from "./arena/arena";
import { STAGE, stageHalfWidth } from "./arena/stage";
import { type Context2D, ellipseSpans } from "./canvas";
import { type ColorName, PALETTE } from "./palette";
import type { FighterSheets } from "./sprites";
import { type PlacedView, project, SQUASH } from "./view";

/** Everything a drawing function needs for one frame. */
export interface Frame {
	context: Context2D;
	view: PlacedView;
	world: World;
	arena: Arena;
	sheets: FighterSheets;
	/** How far we are between the last two simulation steps, 0..1. */
	blend: number;
	/** Reduce flashes: no white flashes, no fast blinking. */
	calm: boolean;
	/** The floor is dimmed for a charging Topple. */
	dimmed: boolean;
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

/** Where the arena picture's top left corner is on screen. */
export const stageCorner = ({ view }: Frame) => ({
	left: view.centreX - STAGE.centreX,
	top: view.centreY - STAGE.centreY,
});

/**
 * Light and shadow on the floor: show a circle of a darker or brighter copy of the picture. It
 * keeps hard pixel edges, and stops at the platform's edge. `radius` is in logical pixels.
 */
export function floorPatch(
	frame: Frame,
	layer: HTMLCanvasElement,
	centreX: number,
	centreY: number,
	radius: number,
): void {
	const { left, top } = stageCorner(frame);
	ellipseSpans(centreX, centreY, radius, radius * SQUASH, (x, y, width) => {
		const row = Math.round(y - top);
		const half = stageHalfWidth(row);
		const from = Math.max(Math.round(x - left), Math.ceil(STAGE.centreX - half));
		const to = Math.min(Math.round(x - left) + width, Math.floor(STAGE.centreX + half));
		if (row < 0 || row >= STAGE.height || to <= from) return;
		frame.context.drawImage(layer, from, row, to - from, 1, from + left, y, to - from, 1);
	});
}

/** A soft-edged shadow under something standing on the sand. */
export function contactShadow(frame: Frame, x: number, y: number, radius: number): void {
	// The soft edge is only darker than the floor while the floor is lit.
	if (!frame.dimmed) floorPatch(frame, frame.arena.shade, x, y, radius * 1.25);
	floorPatch(frame, frame.arena.night, x, y, radius * 0.8);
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
