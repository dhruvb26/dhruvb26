import { shadeAt } from "./arena/light";
import { contactShadow, type Frame, toScreen } from "./frame";
import { Grid } from "./grid";
import { darker, ID, lighter } from "./palette";

/** Half a crate's width; its lid is as tall as this is wide. */
const HALF = 20;
const CRATE_HEIGHT = 17;
const LAYER_HEIGHT = 6;
const QUARTER = HALF / 2;
const GRID_HEIGHT = HALF + CRATE_HEIGHT * 2 + 2;

/** Two crates of criss-crossed wooden blocks in isometric view. */
function paintCrates(): Grid {
	const grid = new Grid(HALF * 2 + 2, GRID_HEIGHT);
	paintCrate(grid, 1 + CRATE_HEIGHT);
	paintCrate(grid, 1);
	grid.outline();
	return grid;
}

function paintCrate(grid: Grid, top: number): void {
	for (let x = 0; x < HALF * 2; x++) {
		const onLeft = x < HALF;
		const along = onLeft ? x : x - HALF;
		const lidStart = top + (onLeft ? QUARTER - 1 - (x >> 1) : along >> 1);
		const sideStart = top + QUARTER + (onLeft ? x >> 1 : QUARTER - 1 - (along >> 1));
		for (let y = lidStart; y < sideStart; y++) {
			grid.set(x + 1, y, (x * 3 + y * 5) % 11 === 0 ? ID.k2 : ID.d5);
		}
		for (let below = 0; below < CRATE_HEIGHT; below++) {
			grid.set(x + 1, sideStart + below, sideColor(onLeft, along, below, top));
		}
	}
}

/** Three layers a crate; each shows one long side or three block ends, alternating. */
function sideColor(onLeft: boolean, along: number, below: number, top: number) {
	if (below === 0) return onLeft ? ID.k2 : ID.d5;
	const layer = Math.floor(below / LAYER_HEIGHT);
	const showsEnds = (layer + (onLeft ? 0 : 1) + (top > 1 ? 1 : 0)) % 2 === 1;
	const seam = below % LAYER_HEIGHT === 0;
	const gap = showsEnds && (along === 6 || along === 13);
	const grain = !showsEnds && below % LAYER_HEIGHT === 3 && (along * 7 + below) % 5 < 2;
	const isLine = seam || gap || grain;
	if (onLeft) return isLine ? ID.k0 : ID.k1;
	return isLine ? ID.k1 : ID.k2;
}

const crates = paintCrates();
const LIT = [0, 1, 2].map((steps) => crates.toCanvas(darker(steps)));
const FLASH = crates.toCanvas((id) => (id === ID.n0 ? id : lighter(2)(id)));

export function drawStack(frame: Frame, x: number, y: number, z: number, hitFlash: number): void {
	const [screenX, screenY] = toScreen(frame, { x, y }, z);
	const hop = Math.round(hitFlash * 16);
	if (z < 0.1) contactShadow(frame, screenX - 3, screenY + 1, HALF + 2);
	const sprite = hitFlash > 0.1 && !frame.calm ? FLASH : LIT[Math.max(0, shadeAt(x, y) - 1)];
	frame.context.drawImage(sprite, screenX - HALF - 1, screenY + QUARTER + 2 - GRID_HEIGHT - hop);
}
