/** Daylight: which way the sun shines and what it does to whatever stands in it. */
import { repaint } from "../../render/canvas";

/** Where a shadow falls, in pixels right and down for every pixel of height. */
export const SHADOW = { right: 0.62, down: 0.24 } as const;

/** A copy with a warm rim along its upper left edges, where the sun catches it. */
export function sunlit(source: HTMLCanvasElement): HTMLCanvasElement {
	const { width, height } = source;
	const context = source.getContext("2d");
	if (!context) return source;
	const { data } = context.getImageData(0, 0, width, height);
	const isEmpty = (x: number, y: number) => x < 0 || y < 0 || data[(y * width + x) * 4 + 3] === 0;
	const isOutline = (x: number, y: number) => {
		const at = (y * width + x) * 4;
		return data[at] + data[at + 1] + data[at + 2] < 110;
	};
	return repaint(source, (pixel, x, y) => {
		if (pixel[3] === 0 || isOutline(x, y)) return;
		// Just inside the outline, on the side facing the sun.
		const facesSun = isEmpty(x - 2, y) || isEmpty(x, y - 2) || isEmpty(x - 1, y - 1);
		if (!facesSun) return;
		pixel[0] = pixel[0] * 0.72 + 255 * 0.28;
		pixel[1] = pixel[1] * 0.74 + 236 * 0.26;
		pixel[2] = pixel[2] * 0.82 + 190 * 0.18;
	});
}
