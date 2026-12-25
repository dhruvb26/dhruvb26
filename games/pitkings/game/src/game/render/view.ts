/**
 * How the world maps to the screen. Everything is drawn into one low-resolution buffer and scaled
 * up, by a whole number wherever possible, so there is a single pixel grid.
 */
import { ARENA } from "../rules";
import { STAGE } from "./arena/stage";

/** Logical pixels per metre straight across the screen, straight down it, and up into the air. */
export const ACROSS = STAGE.radiusX / ARENA.radius;
export const DOWN = STAGE.radiusY / ARENA.radius;
const UP = 24;
/** Height of a ground circle on screen divided by its width. */
export const SQUASH = DOWN / ACROSS;

/** How much of the colosseum each camera setting shows at least, in logical pixels. */
const SHOWN = {
	/** A tight view of the fight; the camera follows it across the platform. */
	close: { width: 230, height: 200 },
	/** The whole platform and the first rows of the stands. */
	normal: { width: 600, height: 330 },
	/** Everything up to the skyline. */
	wide: { width: 850, height: 500 },
};
/** Upright phones are too narrow for the numbers above, so they only promise a width. */
const SHOWN_UPRIGHT = { close: 230, normal: 290, wide: 440 };
/** A chosen pixel scale may crop more than any camera setting, down to this. */
const LEAST_SHOWN = { width: 96, height: 72 };

/** CSS pixels the interface covers along the sides of the screen. */
export interface Insets {
	top: number;
	right: number;
	bottom: number;
}

export interface Viewport {
	/** CSS pixels. */
	width: number;
	height: number;
	pixelRatio: number;
	/** The camera frames the fight in what these leave free. */
	insets: Insets;
	camera: keyof typeof SHOWN;
	/** CSS pixels per art pixel, or "auto" to let the camera setting decide. */
	pixelScale: "auto" | number;
}

export interface View {
	/** Logical size of the buffer, and how much it is scaled up. */
	width: number;
	height: number;
	zoom: number;
	/** The part of the buffer no interface covers. It starts at the left edge. */
	clearWidth: number;
	clearTop: number;
	clearBottom: number;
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

/**
 * Whole numbers keep every art pixel the same size. Small screens would jump straight from 2x to
 * 1x, so half steps are allowed between those, and tiny previews scale freely.
 */
function crispZoom(zoom: number): number {
	if (zoom >= 2) return Math.floor(zoom);
	return zoom >= 1 ? Math.floor(zoom * 2) / 2 : zoom;
}

function chooseZoom({ camera, pixelScale, pixelRatio }: Viewport, width: number, height: number) {
	const fitting = (area: { width: number; height: number }) =>
		Math.min(width / area.width, height / area.height);
	if (pixelScale !== "auto") {
		return Math.max(1, Math.round(Math.min(pixelScale * pixelRatio, fitting(LEAST_SHOWN))));
	}
	if (camera === "close") {
		// However large the screen is, stay close enough to feel in the middle of it.
		const cover = Math.ceil(Math.max(width / 512, height / 288));
		return Math.max(1, Math.min(cover, Math.round(fitting(SHOWN.close))));
	}
	return crispZoom(height > width ? width / SHOWN_UPRIGHT[camera] : fitting(SHOWN[camera]));
}

export function computeView(viewport: Viewport): View {
	const { width, height, pixelRatio, insets } = viewport;
	const deviceWidth = Math.max(1, Math.round(width * pixelRatio));
	const deviceHeight = Math.max(1, Math.round(height * pixelRatio));
	const zoom = chooseZoom(viewport, deviceWidth, deviceHeight);
	const logicalWidth = Math.ceil(deviceWidth / zoom);
	const logicalHeight = Math.ceil(deviceHeight / zoom);
	const perCssPixel = pixelRatio / zoom;
	return {
		width: logicalWidth,
		height: logicalHeight,
		zoom,
		clearWidth: Math.round(logicalWidth - insets.right * perCssPixel),
		clearTop: Math.round(insets.top * perCssPixel),
		clearBottom: Math.round(logicalHeight - insets.bottom * perCssPixel),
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
