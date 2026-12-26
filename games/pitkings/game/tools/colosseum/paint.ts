/**
 * Paints the colosseum around the platform and seats the audience. Run it after changing anything in
 * this folder:  bun tools/colosseum/paint.ts
 *
 * Writes src/assets/colosseum.png (behind the platform), colosseum-near.png (in front of it),
 * crowd.png and crowd-seats.json.
 */
import { writeFileSync } from "node:fs";
import { SCENE } from "../../src/game/arenas/colosseum/stage";
import { ACROSS } from "../../src/game/render/view";
import { hash, noise, Picture, type RampName, shade } from "../picture";
import { loadPng, savePng } from "../png";
import {
	BAY,
	crownHeight,
	GALLERY_HEIGHT,
	isCollapsed,
	isShaded,
	isStair,
	onScreen,
	SEAT_ROWS,
	spotAt,
	traceColumn,
	UP,
} from "./bowl";
import { HORIZON, paintLandscape } from "./landscape";
import { LOOK_COUNT, paintPeople } from "./people";
import { paintStone } from "./stone";

const { width, height, centreX, centreY } = SCENE;
const assets = new URL("../../src/game/arenas/colosseum/", import.meta.url).pathname;
const plants = loadPng(new URL("./plants.png", import.meta.url).pathname);
/** Tufts, flowers and hanging ivy in plants.png: left edge, width, height. */
const PLANTS = {
	tufts: [
		[0, 23, 24],
		[25, 23, 20],
		[50, 18, 21],
	],
	flower: [70, 29, 31],
	ivy: [
		[101, 58, 57],
		[161, 21, 56],
	],
};

const far = new Picture(width, height);
/** Whoever falls is gone before they get lower than this. */
const near = new Picture(width, centreY + 470);
paintLandscape({ picture: far, centreX, centreY });

for (let x = 0; x < width; x++) {
	const column = traceColumn(x - centreX, -centreY, height - centreY);
	column.forEach((hit, y) => {
		if (!hit || hit.spot.part === "field") return;
		const paint = paintStone(hit, crownHeight(hit.angle), x, y);
		if (paint === "open") return;
		far.set(x, y, paint);
		if (Math.cos(hit.angle) < 0 && hit.spot.part !== "pit") near.set(x, y, paint);
	});
	// The meadow in front of the ruin hides whoever falls as well.
	for (let y = height - 1; y >= 0; y--) {
		const hit = column[y];
		if (hit?.spot.part !== "field") continue;
		const color = far.get(x, y);
		if (Math.cos(hit.angle) < 0 && y - centreY > HORIZON && color) near.set(x, y, color);
	}
}

const layerFor = (angle: number) => (Math.cos(angle) < 0 ? [far, near] : [far]);

/** Striped cloth on poles over the upper seats. */
function awning(angle: number, stripes: [RampName, RampName], span: number): void {
	const foot = spotAt(10.98, angle).height;
	const [dx, dy] = onScreen(11.1, angle, foot);
	const left = Math.round(centreX + dx - span / 2);
	const base = Math.round(centreY + dy);
	const poles = 23;
	for (const pole of [1, span - 3]) {
		for (let y = 0; y < poles; y++) {
			far.set(left + pole, base - y, shade("brown", 3, 0, 0));
			far.set(left + pole + 1, base - y, shade("brown", 1, 0, 0));
		}
	}
	for (let x = 0; x < span; x++) {
		const sag = Math.round(Math.sin((x / (span - 1)) * Math.PI) * 3);
		const ramp = stripes[Math.floor(x / 5) % 2];
		const scallop = Math.round(Math.abs(Math.sin((x / 5) * Math.PI)) * 2);
		for (let y = 0; y < 15 + scallop; y++) {
			const isValance = y >= 11;
			const level = isValance ? 1.2 : 2.7 - (y > 8 ? 0.8 : 0) + (y < 2 ? 0.6 : 0);
			far.set(left + x, base - poles - 9 + y + sag, shade(ramp, level, x, y));
		}
	}
}

function banner(angle: number, ramp: RampName, trim: RampName): void {
	const [dx, dy] = onScreen(10.66, angle, spotAt(10.8, angle).height);
	const left = Math.round(centreX + dx) - 5;
	const top = Math.round(centreY + dy) + 1;
	for (let x = 0; x < 11; x++) {
		const length = 25 - Math.abs(5 - x) * 0.9;
		for (let y = 0; y < length; y++) {
			const isTrim = y < 2 || y > length - 3 || x === 0 || x === 10;
			const isBand = Math.abs(y - 11 - (x - 5) * 0.5) < 2;
			const fold = Math.sin(x * 1.1 + 0.5) * 0.6;
			far.set(left + x, top + y, shade(isTrim || isBand ? trim : ramp, 2.2 + fold, x, y));
		}
	}
}

const covered: { angle: number; reach: number }[] = [];
for (const [bay, first, second, span] of [
	[-7, "red", "cream", 58],
	[3, "blue", "cream", 52],
	[7, "red", "cream", 56],
] as const) {
	awning(bay * BAY, [first, second], span);
	covered.push({ angle: bay * BAY, reach: (span / 2 + 4) / (11.1 * ACROSS) });
}
const BANNERS: [RampName, RampName][] = [
	["red", "ochre"],
	["cream", "red"],
	["blue", "cream"],
];
for (let bay = -9; bay <= 9; bay += 3) {
	const [cloth, trim] = BANNERS[(((bay / 3) % 3) + 3) % 3];
	banner((bay + 0.5) * BAY, cloth, trim);
}

/** Plants from the platform picture, so stone and ruin share the same growth. */
function plant(
	[from, size, tall]: number[],
	angle: number,
	radius: number,
	hangs = false,
	seed = 0,
) {
	const [dx, dy] = onScreen(radius, angle, spotAt(radius, angle).height);
	const left = Math.round(centreX + dx - size / 2);
	const top = Math.round(centreY + dy) - (hangs ? 3 : tall - 2);
	for (const layer of layerFor(angle)) {
		layer.stamp(plants, left, top, {
			from,
			width: size,
			flip: seed % 2 === 1,
			dark: isShaded(radius, angle, spotAt(radius, angle).height + 0.1),
		});
	}
}
const occupied: { x: number; y: number }[] = [];
for (let i = 0; i < 64; i++) {
	const angle = (hash(i, 31) * 2 - 1) * Math.PI;
	const row = SEAT_ROWS[Math.floor(hash(i, 32) * SEAT_ROWS.length)];
	const isFlower = i % 7 === 3;
	if (Math.cos(angle) < -0.9) continue;
	const radius = hash(i, 33) < 0.35 ? 8.5 : row.radius + 0.1;
	plant(isFlower ? PLANTS.flower : PLANTS.tufts[i % 3], angle, radius, false, i);
	const [dx, dy] = onScreen(radius, angle, spotAt(radius, angle).height);
	occupied.push({ x: dx, y: dy });
}
for (let i = 0; i < 15; i++) {
	const angle = -1.45 + (i / 14) * 2.9 + (hash(i, 34) - 0.5) * 0.12;
	plant(PLANTS.ivy[i % 2], angle, i % 3 === 0 ? 10.7 : 8.36, true, i);
}

/** x, y of the feet from the platform's centre, look, column block (view and light). */
const seats: Record<"far" | "near", number[][]> = { far: [], near: [] };
const isTaken = (dx: number, dy: number) =>
	occupied.some(({ x, y }) => Math.abs(x - dx) < 11 && dy - y > -14 && dy - y < 12);
for (const { index, radius } of SEAT_ROWS) {
	const spacing = 9.5 / (radius * ACROSS);
	for (let seat = 0, angle = -Math.PI; angle < Math.PI; seat++, angle += spacing) {
		const seed = seat * 7 + index * 1031;
		const isNear = Math.cos(angle) < 0;
		if (isStair(angle) || isCollapsed(angle, index)) continue;
		if (hash(seed, 41) < 0.12 + (noise(angle * 7 + 9, index, 42) > 0.66 ? 0.5 : 0)) continue;
		if (index >= 4 && covered.some((it) => Math.abs(it.angle - angle) < it.reach)) continue;
		const spot = spotAt(radius, angle);
		const [dx, dy] = onScreen(radius, angle, spot.height);
		if (isTaken(dx, dy) || Math.abs(dx) > width / 2 - 10) continue;
		const dark = isShaded(radius, angle, spot.height + 0.45);
		const block = (isNear ? 1 : 0) + (dark ? 2 : 0);
		const look = Math.floor(hash(seat, index, 43) * LOOK_COUNT);
		seats[isNear ? "near" : "far"].push([
			Math.round(dx + (hash(seed, 44) - 0.5) * 3),
			Math.round(dy + 2),
			look,
			block,
		]);
	}
}
for (const list of Object.values(seats)) list.sort((a, b) => a[1] - b[1]);

savePng(`${assets}colosseum.png`, far);
savePng(`${assets}colosseum-near.png`, near);
savePng(`${assets}crowd.png`, paintPeople());
writeFileSync(`${assets}crowd-seats.json`, seatList());
console.log("seats", seats.far.length, seats.near.length, "gallery", GALLERY_HEIGHT * UP);

/** One seat per line, laid out the way Biome wants JSON. */
function seatList(): string {
	const lines = (list: number[][]) => list.map((seat) => `\t\t[${seat.join(", ")}]`).join(",\n");
	return `{\n\t"far": [\n${lines(seats.far)}\n\t],\n\t"near": [\n${lines(seats.near)}\n\t]\n}\n`;
}
