import { context2d, createCanvas } from "../../render/canvas";
import { type ColorName, PALETTE } from "../../render/palette";

/** Index into the palette; 0 is transparent. */
export type ColorId = number;

const NAMES = Object.keys(PALETTE) as ColorName[];

const TRANSPARENT: ColorId = 0;
export const ID = Object.fromEntries(NAMES.map((name, i) => [name, i + 1])) as Record<
	ColorName,
	ColorId
>;

const channels = (hex: string) => {
	const value = Number.parseInt(hex.slice(1), 16);
	return [value >> 16, (value >> 8) & 255, value & 255] as const;
};

/** Palette id -> packed little-endian RGBA, ready for an ImageData buffer. */
const PACKED = new Uint32Array([
	0,
	...NAMES.map((name) => {
		const [red, green, blue] = channels(PALETTE[name]);
		return ((255 << 24) | (blue << 16) | (green << 8) | red) >>> 0;
	}),
]);

const idByPacked = new Map(Array.from(PACKED, (packed, id) => [packed, id]));
/** Prop images are saved in palette colours, so this is an exact lookup. */
const idFromPacked = (packed: number): ColorId => idByPacked.get(packed) ?? TRANSPARENT;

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
	stamp(source: Grid, left: number, top: number): void {
		for (let y = 0; y < source.height; y++) {
			for (let x = 0; x < source.width; x++) {
				const id = source.get(x, y);
				if (id !== TRANSPARENT) this.set(left + x, top + y, id);
			}
		}
	}

	toCanvas(): HTMLCanvasElement {
		const canvas = createCanvas(this.width, this.height);
		const context = context2d(canvas);
		const image = context.createImageData(this.width, this.height);
		const pixels = new Uint32Array(image.data.buffer);
		for (let i = 0; i < pixels.length; i++) {
			pixels[i] = PACKED[this.cells[i]];
		}
		context.putImageData(image, 0, 0);
		return canvas;
	}
}
