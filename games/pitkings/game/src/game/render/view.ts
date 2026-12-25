/**
 * How the world maps to the screen. Everything is drawn into one low-resolution buffer and blown
 * up by a whole number, so there is a single pixel grid.
 */
import { ARENA } from "../rules";
import { STAGE } from "./arena/stage";

/** Logical pixels per metre straight across the screen, straight down it, and up into the air. */
export const ACROSS = STAGE.radiusX / ARENA.radius;
export const DOWN = STAGE.radiusY / ARENA.radius;
const UP = 24;
/** Height of a ground circle on screen divided by its width. */
export const SQUASH = DOWN / ACROSS;

/** Closest the camera goes: at least this much of the arena stays in view. */
const CLOSEST_AUTO = { width: 230, height: 200 };
const CLOSEST_CHOSEN = { width: 96, height: 72 };

export interface Viewport {
	/** CSS pixels. */
	width: number;
	height: number;
	pixelRatio: number;
	/** CSS pixels covered by a side panel on the right; the camera frames what is left. */
	insetRight: number;
	/** CSS pixels per art pixel, or "auto" to fill the screen with the arena. */
	pixelScale: "auto" | number;
}

export interface View {
	/** Logical size of the buffer, and the whole number it is scaled by. */
	width: number;
	height: number;
	zoom: number;
	/** Logical width not covered by a side panel. */
	clearWidth: number;
	/** The spot on screen the camera aims with. */
	focusX: number;
	focusY: number;
	/** Physical pixels. */
	deviceWidth: number;
	deviceHeight: number;
	/** Logical pixels per CSS pixel. */
	perCssPixel: number;
}

/** A view with the camera in place: where the platform's centre is on screen. */
export interface PlacedView extends View {
	centreX: number;
	centreY: number;
}

export function computeView(viewport: Viewport): View {
	const { width, height, pixelRatio, insetRight, pixelScale } = viewport;
	const deviceWidth = Math.max(1, Math.round(width * pixelRatio));
	const deviceHeight = Math.max(1, Math.round(height * pixelRatio));
	const cover = Math.ceil(Math.max(deviceWidth / STAGE.width, deviceHeight / STAGE.height));
	const isAuto = pixelScale === "auto";
	const wanted = isAuto ? cover : Math.round(pixelScale * pixelRatio);
	const least = isAuto ? CLOSEST_AUTO : CLOSEST_CHOSEN;
	const closest = Math.round(Math.min(deviceWidth / least.width, deviceHeight / least.height));
	const zoom = Math.max(1, Math.min(wanted, closest));
	const logicalWidth = Math.ceil(deviceWidth / zoom);
	const logicalHeight = Math.ceil(deviceHeight / zoom);
	const perCssPixel = pixelRatio / zoom;
	const clearWidth = Math.round(logicalWidth - insetRight * perCssPixel);
	return {
		width: logicalWidth,
		height: logicalHeight,
		zoom,
		clearWidth,
		focusX: Math.round(clearWidth / 2),
		// Portrait screens keep the bottom free for the touch controls, wide ones the top for the HUD.
		focusY: Math.round(logicalHeight * (logicalHeight > logicalWidth ? 0.45 : 0.54)),
		deviceWidth,
		deviceHeight,
		perCssPixel,
	};
}

/** Ground position (metres) to logical pixels from the platform's centre. */
export const projectFromCentre = (x: number, y: number): [x: number, y: number] => [
	((x - y) / Math.SQRT2) * ACROSS,
	((x + y) / Math.SQRT2) * DOWN,
];

/** World position (metres) to logical pixels on screen. */
export function project(view: PlacedView, x: number, y: number, z = 0): [x: number, y: number] {
	const [across, down] = projectFromCentre(x, y);
	return [Math.round(view.centreX + across), Math.round(view.centreY + down - z * UP)];
}
