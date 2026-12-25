/** The broken column obstacle. Its PNG is already saved in palette colours. */
import { clamp } from "../../engine/math";
import { canvasFrom, ellipseSpans, loadImage, repaint } from "../../render/canvas";
import { dither, hash } from "../../render/noise";
import { ACROSS, SQUASH } from "../../render/view";
import type { ArenaArt } from "../define";
import columnUrl from "./column.png";
import { type ColorId, Grid, ID } from "./grid";

export const loadColumn = async (radius: number) =>
	buildColumn(Grid.fromCanvas(canvasFrom(await loadImage(columnUrl))), radius);

/** Carved stone from dark to light. */
const STONE = [ID.n1, ID.s0, ID.s1, ID.s2, ID.s3, ID.s4, ID.s5, ID.s6, ID.s7];

/** Pick a step of stone. Only a thin strip where two steps meet is dithered. */
const stoneAt = (level: number, x: number, y: number): ColorId =>
	STONE[clamp(Math.round(level + dither(x, y) * 0.3), 0, STONE.length - 1)];

/** The travertine colours of the platform picture, dark to light. */
const TRAVERTINE = [
	0x211615, 0x3a2a2a, 0x563c3a, 0x70524b, 0x7f6158, 0xa28671, 0xbca187, 0xcfb59c, 0xdfceb0,
	0xeee5cb,
];

/** Repaint by brightness, so the column is cut from the same stone as the platform. */
const weathered = (source: HTMLCanvasElement) =>
	repaint(source, (pixel) => {
		if (pixel[3] === 0) return;
		const brightness = (pixel[0] * 0.35 + pixel[1] * 0.5 + pixel[2] * 0.15) / 235;
		const step = Math.min(1, brightness * 1.28) * (TRAVERTINE.length - 1);
		const color = TRAVERTINE[Math.round(step)];
		pixel.set([color >> 16, (color >> 8) & 255, color & 255]);
	});

/** Stand the column on a round step whose rim is exactly the collision circle. */
function buildColumn(column: Grid, radius: number): ArenaArt["column"] {
	const radiusX = Math.round(radius * ACROSS) - 1;
	const radiusY = Math.round(radiusX * SQUASH);
	const stepHeight = 5;
	const width = radiusX * 2 + 2;
	const footX = width >> 1;
	const height = column.height + radiusY + stepHeight;
	const footY = height - radiusY - 2;
	const grid = new Grid(width, height);

	ellipseSpans(footX, footY, radiusX, radiusY, (left, y, span) => {
		for (let x = left; x < left + span; x++) {
			const turn = (x - footX) / radiusX;
			const joint = (x - left) % 13 === 5;
			grid.set(x, y, stoneAt(2.6 + turn * 1.3 - (joint ? 1.2 : 0), x, y));
		}
	});
	ellipseSpans(footX, footY - stepHeight, radiusX, radiusY, (left, y, span) => {
		for (let x = left; x < left + span; x++) {
			const rim = x === left || x === left + span - 1 || y >= footY - stepHeight + radiusY - 1;
			const worn = hash(x >> 1, y, 71) > 0.86 ? -0.8 : 0;
			grid.set(x, y, stoneAt((rim ? 6 : 4.7) + worn + (x - footX) / 60, x, y));
		}
	});
	// Fallen chips on the step.
	for (const [x, y, size] of [
		[-19, -1, 3],
		[17, -3, 4],
		[14, 1, 2],
	]) {
		grid.rect(footX + x, footY - stepHeight + y, size + 1, size, ID.n1);
		grid.rect(footX + x, footY - stepHeight + y - 1, size, size, ID.s4);
		grid.rect(footX + x, footY - stepHeight + y - 1, size, 1, ID.s6);
	}
	const plinthDepth = 9;
	const top = footY - stepHeight + plinthDepth - column.height;
	grid.stamp(column, footX - (column.width >> 1), top);
	return { sprite: weathered(grid.toCanvas()), footX, footY };
}
