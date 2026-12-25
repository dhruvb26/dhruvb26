/** The broken column obstacle. Its PNG is already saved in palette colours. */
import columnUrl from "../../../assets/column.png";
import { ARENA } from "../../rules";
import { canvasFrom, ellipseSpans, loadImage } from "../canvas";
import { Grid } from "../grid";
import { band, hash } from "../noise";
import { ID, STONE } from "../palette";
import { ACROSS, SQUASH } from "../view";
import { relit } from "./relight";

export interface Column {
	/** In the warm spotlight, and while the arena is dimmed. */
	lit: HTMLCanvasElement;
	dark: HTMLCanvasElement;
	/** The point in the sprite that stands on the ground. */
	footX: number;
	footY: number;
}

export async function loadColumn(): Promise<Column> {
	return buildColumn(Grid.fromCanvas(canvasFrom(await loadImage(columnUrl))));
}

/** Stand the column on a round step whose rim is exactly the collision circle. */
function buildColumn(column: Grid): Column {
	const radiusX = Math.round(ARENA.column.radius * ACROSS) - 1;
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
			grid.set(x, y, band(STONE, 2.6 + turn * 1.3 - (joint ? 1.2 : 0), x, y));
		}
	});
	ellipseSpans(footX, footY - stepHeight, radiusX, radiusY, (left, y, span) => {
		for (let x = left; x < left + span; x++) {
			const rim = x === left || x === left + span - 1 || y >= footY - stepHeight + radiusY - 1;
			const worn = hash(x >> 1, y, 71) > 0.86 ? -0.8 : 0;
			grid.set(x, y, band(STONE, (rim ? 6 : 4.7) + worn + (x - footX) / 60, x, y));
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
	const stone = grid.toCanvas();
	return { lit: relit(stone, 1.02, 0.9, 0.66), dark: relit(stone, 0.46, 0.38, 0.46), footX, footY };
}
