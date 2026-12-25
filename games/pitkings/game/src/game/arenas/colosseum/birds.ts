/** White doves that cross the arena in small loose flocks, with their shadows sliding below them. */
import { type Context2D, context2d, createCanvas } from "../../render/canvas";
import type { Frame } from "../../render/frame";
import { hash } from "../../render/noise";
import { SHADOW } from "./light";

/** Seconds between flocks, and how long one takes to cross. */
const EVERY = 16;
const CROSSING = 7;
const HEIGHT = 90;

/** Flying right: wings up, level and down. */
const FRAMES = [
	[
		"...##......",
		"..#wo#.....",
		"..#wwo#....",
		"###www###..",
		"#ooowwwwb#.",
		".#######...",
		"...........",
		"...........",
	],
	[
		"...........",
		"...........",
		"...........",
		"###.####...",
		"#oowwwwwb#.",
		".##owwo##..",
		"...####....",
		"...........",
	],
	[
		"...........",
		"...........",
		"...........",
		"#########..",
		"#oowwwwwb#.",
		".##oow###..",
		"...#ow#....",
		"....##.....",
	],
];
const COLORS: Record<string, string> = { "#": "#4a4152", w: "#fbf6e9", o: "#c9c2c4", b: "#d99a4e" };
const SIZE = { width: FRAMES[0][0].length, height: FRAMES[0].length };
/** One beat of the wings, as indexes into FRAMES. */
const BEAT = [0, 1, 2, 1];

/** Every frame flying right and left, in the row of birds and the row of their shadows. */
function bake(): HTMLCanvasElement {
	const sheet = context2d(createCanvas(SIZE.width * FRAMES.length * 2, SIZE.height * 2));
	FRAMES.forEach((rows, frame) => {
		rows.forEach((row, y) => {
			[...row].forEach((letter, x) => {
				if (letter === ".") return;
				const right = frame * SIZE.width + x;
				const left = (FRAMES.length + frame + 1) * SIZE.width - 1 - x;
				for (const column of [right, left]) {
					sheet.fillStyle = COLORS[letter];
					sheet.fillRect(column, y, 1, 1);
					sheet.fillStyle = "#4a2f3a";
					sheet.fillRect(column, SIZE.height + y, 1, 1);
				}
			});
		});
	});
	return sheet.canvas;
}

export class Birds {
	private readonly sheet = bake();

	draw({ context, view, world }: Frame): void {
		const { time } = world;
		const flight = Math.floor(time / EVERY);
		// Each flock sets off a little later than the start of its turn.
		const progress = (time - flight * EVERY - 4) / CROSSING;
		if (progress < 0 || progress > 1) return;
		const heading = hash(flight, 301) < 0.5 ? 1 : -1;
		const lane = -40 - hash(flight, 302) * 110;
		const count = 4 + Math.floor(hash(flight, 303) * 4);
		const reach = view.width / 2 + 110;
		for (let i = 0; i < count; i++) {
			const seed = flight * 10 + i;
			const behind = i * 17 + hash(seed, 304) * 12;
			const x = view.centreX + heading * ((progress * 2 - 1) * reach + 40 - behind);
			const bob = Math.sin(time * 3 + i * 2) * 3;
			const y = view.centreY + lane + (hash(seed, 305) - 0.5) * 46 - progress * 40 + bob;
			// They flap for a moment, then glide.
			const glides = Math.sin(time * 1.6 + i * 1.1) < -0.3;
			const pose = glides ? 1 : BEAT[Math.floor(time * 11 + i * 1.7) % BEAT.length];
			const column = pose + (heading > 0 ? 0 : FRAMES.length);
			context.globalAlpha = 0.25;
			drawBird(
				context,
				this.sheet,
				column,
				1,
				x + HEIGHT * SHADOW.right,
				y + HEIGHT * (1 + SHADOW.down),
			);
			context.globalAlpha = 1;
			drawBird(context, this.sheet, column, 0, x, y);
		}
	}
}

function drawBird(
	context: Context2D,
	sheet: HTMLCanvasElement,
	column: number,
	row: number,
	x: number,
	y: number,
): void {
	const { width, height } = SIZE;
	const left = Math.round(x - width / 2);
	const top = Math.round(y - height / 2);
	context.drawImage(sheet, column * width, row * height, width, height, left, top, width, height);
}
