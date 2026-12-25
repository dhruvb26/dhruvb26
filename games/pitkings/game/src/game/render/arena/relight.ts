/** Copies of a picture with every pixel repainted. */
import { context2d, createCanvas } from "../canvas";

type Pixel = Uint8ClampedArray;

/** Copy a canvas, changing each pixel in place. */
export function repaint(
	source: HTMLCanvasElement,
	paint: (pixel: Pixel, x: number, y: number) => void,
): HTMLCanvasElement {
	const { width, height } = source;
	const canvas = createCanvas(width, height);
	const context = context2d(canvas);
	context.drawImage(source, 0, 0);
	const image = context.getImageData(0, 0, width, height);
	for (let i = 0; i < width * height; i++) {
		paint(image.data.subarray(i * 4, i * 4 + 4), i % width, Math.floor(i / width));
	}
	context.putImageData(image, 0, 0);
	return canvas;
}

export const relit = (source: HTMLCanvasElement, red: number, green: number, blue: number) =>
	repaint(source, (pixel) => {
		pixel[0] *= red;
		pixel[1] *= green;
		pixel[2] *= blue;
	});
