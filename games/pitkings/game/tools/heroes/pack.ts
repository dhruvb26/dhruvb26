/**
 * Packs a hero's single frames into the sheet the game loads.
 *
 *   bun tools/heroes/pack.ts <folder with the frames> src/game/heroes/vyre/vyre
 *
 * writes vyre.png and vyre.json (where every pose is). Frames are called <pose>_<view>_<nn>.png and
 * are all 96 x 96 with the point between the feet at (48, 80). If there is a second folder next to
 * the first, called the same plus "-egg", with the same frames holding the egg, the place of the egg
 * is measured from it; a held.json among the frames gives it outright, by frame. Otherwise the game
 * uses the places in the hero's own file.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { Picture } from "../picture";
import { loadPng, savePng } from "../png";

const SIZE = 96;
const FOOT = { x: 48, y: 80 };
/** Columns of the standing row, starting with the hero facing the viewer. */
const TURN = ["s", "se", "e", "ne", "n", "nw", "w", "sw"];
/** Poses that are drawn once from the front and once from behind, and mirrored for the left. */
const VIEWS = { front: "se", back: "ne" } as const;
const POSES = ["walk", "cast", "plant", "dash"];

interface Strip {
	row: number;
	count: number;
	held?: Held[];
}

/** The foot of what he holds, from the point between his feet. */
interface Held {
	x: number;
	y: number;
	behind?: boolean;
}

const [folder, target] = process.argv.slice(2);
if (!(folder && target)) throw new Error("Usage: bun tools/heroes/pack.ts <frames> <target>");
const withEgg = `${folder.replace(/\/$/, "")}-egg`;
const files = readdirSync(folder)
	.filter((name) => /^[a-z]+_[a-z]+_\d\d\.png$/.test(name))
	.sort();

const known: Record<string, Held> = existsSync(`${folder}/held.json`)
	? JSON.parse(readFileSync(`${folder}/held.json`, "utf8"))
	: {};

const isGold = (data: Uint8ClampedArray, at: number) =>
	data[at + 3] > 0 &&
	data[at] > 140 &&
	data[at] - data[at + 2] > 80 &&
	data[at + 1] > data[at] * 0.6;

/** The foot of the gold that only the picture with the egg has. */
function measure(name: string): Held | null {
	const given = known[name.replace(".png", "")];
	if (given) return given;
	if (!existsSync(`${withEgg}/${name}`)) return null;
	const full = loadPng(`${withEgg}/${name}`).data;
	const empty = loadPng(`${folder}/${name}`).data;
	const found: [number, number][] = [];
	for (let i = 0; i < SIZE * SIZE; i++) {
		if (isGold(full, i * 4) && !isGold(empty, i * 4)) found.push([i % SIZE, Math.floor(i / SIZE)]);
	}
	if (found.length < 12) return null;
	const middle = found.reduce((sum, [x]) => sum + x, 0) / found.length;
	const bottom = Math.max(...found.map(([, y]) => y));
	return { x: Math.round(middle) - FOOT.x, y: bottom - FOOT.y };
}

const rows: string[][] = [];
function strip(names: string[]): Strip {
	rows.push(names);
	const spots = names.map(measure);
	const held = spots.filter((spot) => spot !== null);
	const place = { row: rows.length - 1, count: names.length };
	return held.length === names.length ? { ...place, held } : place;
}

const framesOf = (pose: string, view: string) =>
	files.filter((name) => name.startsWith(`${pose}_${view}_`));

const poses: Record<string, unknown> = { stand: strip(TURN.map((view) => `stand_${view}_00.png`)) };
for (const pose of POSES) {
	const front = framesOf(pose, VIEWS.front);
	const back = framesOf(pose, VIEWS.back);
	if (front.length > 0 && back.length > 0) poses[pose] = { front: strip(front), back: strip(back) };
}

/** Everything any frame uses, so that no cell is larger than it has to be. */
const pictures = new Map(rows.flat().map((name) => [name, loadPng(`${folder}/${name}`)]));
const box = { left: SIZE, top: SIZE, right: 0, bottom: 0 };
for (const [name, { width, height, data }] of pictures) {
	if (width !== SIZE || height !== SIZE) throw new Error(`${name} is ${width} x ${height}`);
	for (let i = 0; i < SIZE * SIZE; i++) {
		if (data[i * 4 + 3] === 0) continue;
		box.left = Math.min(box.left, (i % SIZE) - 1);
		box.right = Math.max(box.right, (i % SIZE) + 2);
		box.top = Math.min(box.top, Math.floor(i / SIZE) - 1);
		box.bottom = Math.max(box.bottom, Math.floor(i / SIZE) + 2);
	}
}
const [left, top] = [Math.max(0, box.left), Math.max(0, box.top)];
const cellWidth = Math.min(SIZE, box.right) - left;
const cellHeight = Math.min(SIZE, box.bottom) - top;
const columns = Math.max(...rows.map((row) => row.length));

const sheet = new Picture(columns * cellWidth, rows.length * cellHeight);
rows.forEach((names, row) => {
	names.forEach((name, column) => {
		const { data } = pictures.get(name) as Picture;
		for (let y = 0; y < cellHeight; y++) {
			const from = ((y + top) * SIZE + left) * 4;
			const to = ((row * cellHeight + y) * sheet.width + column * cellWidth) * 4;
			sheet.data.set(data.subarray(from, from + cellWidth * 4), to);
		}
	});
});

const layout = {
	cellWidth,
	cellHeight,
	footX: FOOT.x - left,
	footY: FOOT.y - top,
	columns,
	poses,
};
savePng(`${target}.png`, sheet);
writeFileSync(`${target}.json`, `${JSON.stringify(layout, null, "\t")}\n`);
