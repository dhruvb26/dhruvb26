/**
 * The painted stage. assets/platform.png is drawn one image pixel to one logical pixel, and these
 * numbers were measured from it: the ellipse is the outer edge of the kerb, which is exactly where
 * the rules say the platform ends.
 */
export const STAGE = {
	width: 416,
	height: 492,
	centreX: 204.5,
	centreY: 149,
	radiusX: 197,
	radiusY: 132.5,
} as const;

/** The colosseum pictures around it (painted by tools/colosseum), with the same centre. */
export const SCENE = { width: 1280, height: 1200, centreX: 640, centreY: 440 } as const;

/** Half the platform's width on an image row, or 0 above and below it. */
export const stageHalfWidth = (row: number) =>
	STAGE.radiusX * Math.sqrt(Math.max(0, 1 - ((row - STAGE.centreY) / STAGE.radiusY) ** 2));
