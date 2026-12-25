import { PLATFORM_SIZE } from "../../render/view";

/**
 * The painted stage. platform.png is drawn one image pixel to one logical pixel, and these
 * numbers were measured from it: the ellipse is the outer edge of the kerb, which is exactly where
 * the rules say the platform ends.
 */
export const STAGE = {
	width: 416,
	height: 492,
	centreX: 204.5,
	centreY: 149,
	...PLATFORM_SIZE,
} as const;

/** The colosseum pictures around it (painted by tools/colosseum), with the same centre. */
export const SCENE = { width: 1280, height: 1200, centreX: 640, centreY: 440 } as const;
