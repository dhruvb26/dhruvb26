import { context2d, createCanvas } from "./canvas";
import { type ColorId, ID, idFromPacked, PACKED, TRANSPARENT } from "./palette";

/** A sheet of palette ids that is painted pixel by pixel, then baked to a canvas. */
export class Grid {
	readonly cells: Uint8Array;

	constructor(
		readonly width: number,
		readonly height: number,
	) {
		this.cells = new Uint8Array(width * height);
	}

	static fromCanvas(canvas: HTMLCanvasElement): Grid {
		const { width, height } = canvas;
		const grid = new Grid(width, height);
		const { data } = context2d(canvas).getImageData(0, 0, width, height);
		const pixels = new Uint32Array(data.buffer);
		for (let i = 0; i < pixels.length; i++) grid.cells[i] = idFromPacked(pixels[i]);
		return grid;
	}

	get(x: number, y: number): ColorId {
		const inside = x >= 0 && y >= 0 && x < this.width && y < this.height;
		return inside ? this.cells[y * this.width + x] : TRANSPARENT;
	}

	set(x: number, y: number, id: ColorId): void {
		if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.cells[y * this.width + x] = id;
	}

	rect(x: number, y: number, width: number, height: number, id: ColorId): void {
		for (let row = y; row < y + height; row++) {
			for (let column = x; column < x + width; column++) this.set(column, row, id);
		}
	}

	/** Paint another grid on top, skipping its transparent cells. */
	stamp(
		source: Grid,
		left: number,
		top: number,
		{ flip = false, map }: { flip?: boolean; map?: (id: ColorId) => ColorId } = {},
	): void {
		for (let y = 0; y < source.height; y++) {
			for (let x = 0; x < source.width; x++) {
				const id = source.get(flip ? source.width - 1 - x : x, y);
				if (id !== TRANSPARENT) this.set(left + x, top + y, map ? map(id) : id);
			}
		}
	}

	/** Trace a one-pixel dark outline around everything painted so far. */
	outline(id: ColorId = ID.n0): void {
		const before = this.cells.slice();
		const filled = (x: number, y: number) =>
			x >= 0 && y >= 0 && x < this.width && y < this.height && before[y * this.width + x] > 0;
		for (let y = 0; y < this.height; y++) {
			for (let x = 0; x < this.width; x++) {
				const touches =
					filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1);
				if (!filled(x, y) && touches) this.set(x, y, id);
			}
		}
	}

	toCanvas(map?: (id: ColorId) => ColorId): HTMLCanvasElement {
		const canvas = createCanvas(this.width, this.height);
		const context = context2d(canvas);
		const image = context.createImageData(this.width, this.height);
		const pixels = new Uint32Array(image.data.buffer);
		for (let i = 0; i < pixels.length; i++) {
			const id = this.cells[i];
			pixels[i] = PACKED[map && id !== TRANSPARENT ? map(id) : id];
		}
		context.putImageData(image, 0, 0);
		return canvas;
	}
}
