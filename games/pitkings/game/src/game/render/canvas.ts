export type Context2D = CanvasRenderingContext2D;

export function createCanvas(width: number, height: number): HTMLCanvasElement {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	return canvas;
}

export function context2d(canvas: HTMLCanvasElement): Context2D {
	const context = canvas.getContext("2d");
	if (!context) throw new Error("Canvas 2D is not available in this browser");
	return context;
}

export function loadImage(url: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const image = new Image();
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error(`Could not load ${url}`));
		image.src = url;
	});
}

export function canvasFrom(image: HTMLImageElement): HTMLCanvasElement {
	const canvas = createCanvas(image.width, image.height);
	context2d(canvas).drawImage(image, 0, 0);
	return canvas;
}

export function mirrored(source: HTMLCanvasElement): HTMLCanvasElement {
	const canvas = createCanvas(source.width, source.height);
	const context = context2d(canvas);
	context.translate(source.width, 0);
	context.scale(-1, 1);
	context.drawImage(source, 0, 0);
	return canvas;
}

/** Visit every whole pixel on a line. `index` counts from the start. */
export function plotLine(
	fromX: number,
	fromY: number,
	toX: number,
	toY: number,
	plot: (x: number, y: number, index: number) => void,
): void {
	let x = Math.round(fromX);
	let y = Math.round(fromY);
	const endX = Math.round(toX);
	const endY = Math.round(toY);
	const deltaX = Math.abs(endX - x);
	const deltaY = -Math.abs(endY - y);
	const stepX = x < endX ? 1 : -1;
	const stepY = y < endY ? 1 : -1;
	let error = deltaX + deltaY;
	for (let index = 0; ; index++) {
		plot(x, y, index);
		if (x === endX && y === endY) return;
		const doubled = 2 * error;
		if (doubled >= deltaY) {
			error += deltaY;
			x += stepX;
		}
		if (doubled <= deltaX) {
			error += deltaX;
			y += stepY;
		}
	}
}

/** Visit an ellipse as horizontal pixel spans. */
export function ellipseSpans(
	centreX: number,
	centreY: number,
	radiusX: number,
	radiusY: number,
	span: (x: number, y: number, width: number) => void,
): void {
	for (let y = -Math.floor(radiusY); y <= radiusY; y++) {
		const half = Math.round(radiusX * Math.sqrt(Math.max(0, 1 - (y * y) / (radiusY * radiusY))));
		if (half > 0) span(centreX - half, centreY + y, half * 2);
	}
}

/** A copy with every pixel repainted: `paint` changes the four channels in place. */
export function repaint(
	source: HTMLCanvasElement,
	paint: (pixel: Uint8ClampedArray, x: number, y: number) => void,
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
