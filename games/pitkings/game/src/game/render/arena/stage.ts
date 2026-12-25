/**
 * The painted stage. assets/arena-pit.png is drawn one image pixel to one logical pixel, and these
 * numbers were measured from it: the ellipse is the outer edge of the kerb, which is exactly where
 * the rules say the platform ends.
 */
export const STAGE = {
	width: 512,
	height: 288,
	centreX: 259,
	centreY: 127,
	radiusX: 237.8,
	radiusY: 123.75,
} as const;

/** Half the platform's width on an image row, or 0 above and below it. */
export const stageHalfWidth = (row: number) =>
	STAGE.radiusX * Math.sqrt(Math.max(0, 1 - ((row - STAGE.centreY) / STAGE.radiusY) ** 2));
