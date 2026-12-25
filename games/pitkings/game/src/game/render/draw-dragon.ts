/**
 * The ghost dragon. One straight strip of body is bent along the dragon's path slice by slice, so
 * it can wind freely; the head is a sprite of its own. It is painted into a layer first, which
 * lets the whole animal be see-through at once and gives it one halo.
 */
import dragonUrl from "../../assets/dragon.png";
import { DRAGON_LENGTH, DRAGON_START, dragonHead, dragonPoint } from "../engine/dragon";
import { clamp } from "../engine/math";
import { STEP } from "../engine/step";
import { ARENA, VYRE } from "../rules";
import type { Dragon, Vec } from "../types";
import { type Context2D, canvasFrom, context2d, createCanvas, loadImage } from "./canvas";
import { drawFlame } from "./draw-aura";
import { contactShadow, dot, type Frame, pixelRing, toScreen } from "./frame";
import { hash } from "./noise";
import { FLAMES, PALETTE } from "./palette";
import { inRivalColours } from "./sprites";
import { ACROSS } from "./view";

/** Where the parts are in dragon.png, and the pixel each one turns around. */
const HEAD = { x: 0, y: 0, width: 97, height: 72, pivotX: 30, pivotY: 33 };
const BODY = { x: 0, y: 74, width: 90, height: 25, pivotY: 16 };
const CLAW = { x: 0, y: 101, width: 13, height: 21, pivotX: 7, pivotY: 5 };
/** Metres from the head at which a pair of claws hangs down. */
const CLAWS = [2, 5.6];
/** Body width at the neck, compared with the strip in the picture. */
const NECK = 1.45;
/** Metres the head and the body slices are apart. */
const SLICE = 0.045;
const NECK_GAP = 0.1;
/** Metres from where the rules say the dragon is back to the head's pivot: the snout touches
 * whoever is hit at the moment they are hit. */
const SNOUT = 67 / ACROSS - 0.9;
const MOST_TILT = 0.85;
/** The dragon fades away over the last metres of its path. */
const FADE_FROM = ARENA.radius * 2 - 1.5;
const FADE_OVER = 4.5;

/** The player's dragon and the rival's grey one. */
export type DragonSheets = [HTMLCanvasElement, HTMLCanvasElement];

export async function loadDragonSheets(): Promise<DragonSheets> {
	const picture = canvasFrom(await loadImage(dragonUrl));
	return [picture, inRivalColours(picture, 0)];
}

const headOf = (frame: Frame, dragon: Dragon) =>
	dragonHead({ ...dragon, age: dragon.age + (frame.blend - 1) * STEP });

/** Marks everything the dragon is about to sweep, for as long as it has not passed. */
export function drawDragonWarning(frame: Frame, dragon: Dragon): void {
	const { time } = frame.world;
	const { windUp, reach } = VYRE.moves.special;
	const [dark, middle, bright] = FLAMES[dragon.owner.slot];
	const head = headOf(frame, dragon);
	// The mark races out along the path in the first half of the wind-up.
	const reached = DRAGON_START + clamp(dragon.age / (windUp * 0.5), 0, 1) * ARENA.radius * 2.6;
	const { context } = frame;
	const onSand = ({ x, y }: Vec) => Math.hypot(x, y) < ARENA.radius - 0.25;
	const edge = (along: number, side: number): Vec => {
		const at = dragonPoint(dragon, along);
		const next = dragonPoint(dragon, along + 0.05);
		const length = Math.hypot(next.x - at.x, next.y - at.y) || 1;
		return {
			x: at.x - ((next.y - at.y) / length) * side,
			y: at.y + ((next.x - at.x) / length) * side,
		};
	};

	context.fillStyle = PALETTE[dark];
	const crawl = Math.floor(time * 16);
	const from = Math.max(DRAGON_START, head);
	for (let i = Math.ceil(from / 0.06); i * 0.06 < reached; i++) {
		const along = i * 0.06;
		// Rungs of a moving ladder fill the lane...
		const isRung = (((i - crawl) % 12) + 12) % 12 < 5;
		context.globalAlpha = isRung ? 0.34 : 0.16;
		const [leftX, leftY] = toScreen(frame, edge(along, -reach));
		const [rightX, rightY] = toScreen(frame, edge(along, reach));
		if (onSand(edge(along, reach)) && onSand(edge(along, -reach))) {
			context.lineWidth = 2;
			context.strokeStyle = PALETTE[dark];
			context.beginPath();
			context.moveTo(leftX, leftY);
			context.lineTo(rightX, rightY);
			context.stroke();
		}
		context.globalAlpha = 1;
		// ...between two solid edges.
		for (const side of [-reach, reach]) {
			const at = edge(along, side);
			if (!onSand(at)) continue;
			const [x, y] = toScreen(frame, at);
			dot(frame, x - 1, y, 3, 2, "n1");
			dot(frame, x - 1, y - 1, 2, 2, isRung ? bright : middle);
		}
	}

	// The rift it comes out of stays open until the tail is through.
	const rift = dragonPoint(dragon, DRAGON_START);
	if (head < DRAGON_START + DRAGON_LENGTH && onSand(rift)) {
		const [x, y] = toScreen(frame, rift);
		const size = 20 * clamp(dragon.age / (windUp * 0.4), 0, 1);
		const broken = (_: number, i: number) => ((i >> 2) + crawl) % 5 !== 0;
		contactShadow(frame, x, y, size * 0.9);
		pixelRing(frame, x, y, size + 1, dark, 3);
		pixelRing(frame, x, y, size - 1, middle, 2, broken);
		pixelRing(frame, x, y, size - 4, bright, 1, broken);
	}

	// A ring closes on the caster while they gather the flame.
	if (dragon.age < windUp) {
		const [x, y] = toScreen(frame, dragon);
		const inward = 1 - (((dragon.age / windUp) * 2) % 1);
		pixelRing(frame, x, y, 16 + inward * 34, dark, 3, (_, i) => (i >> 2) % 3 !== 0);
		pixelRing(frame, x, y, 15 + inward * 34, bright, 2, (_, i) => (i >> 2) % 3 !== 0);
	}
}

/** Height above the sand: up out of the ground, a long wave, and off over the far wall. */
function heightAt(along: number, time: number): number {
	const rise = clamp((along - DRAGON_START) / 2.4, 0, 1);
	const leave = Math.max(0, along - ARENA.radius * 1.7);
	return 0.9 * rise * (2 - rise) + Math.sin(along * 1.1 - time * 5) * 0.3 * rise + leave * 0.35;
}

/** Whether something standing at `at` should be drawn on top of the dragon. */
export function standsInFront(dragon: Dragon, at: Vec): boolean {
	let nearest = Number.POSITIVE_INFINITY;
	let depth = 0;
	for (let along = DRAGON_START; along < ARENA.radius * 2; along += 0.3) {
		const point = dragonPoint(dragon, along);
		const gap = Math.hypot(point.x - at.x, point.y - at.y);
		if (gap >= nearest) continue;
		nearest = gap;
		depth = point.x + point.y;
	}
	return at.x + at.y > depth - 0.5;
}

export class DragonPainter {
	private readonly layer = context2d(createCanvas(1, 1));
	private readonly silhouette = context2d(createCanvas(1, 1));
	private readonly small = context2d(createCanvas(1, 1));

	constructor(private readonly sheets: DragonSheets) {}

	draw(frame: Frame, dragon: Dragon): void {
		const head = headOf(frame, dragon);
		if (head <= DRAGON_START) return;
		const { context, calm, world } = frame;
		const { width, height } = frame.view;
		const { slot } = dragon.owner;
		const fade = clamp(1 - (head - DRAGON_LENGTH * 0.5 - FADE_FROM) / FADE_OVER, 0, 1);
		this.drawShadow(frame, dragon, head);
		this.drawWisps(frame, dragon, head);

		this.fit(width, height);
		this.paintBody(frame, dragon, head - SNOUT);

		// One colour, blurred by shrinking it: the glow. Dark first, so it stands off bright sand.
		const { layer, silhouette, small } = this;
		const paintGlow = (color: string, alpha: number, spread: number) => {
			silhouette.globalCompositeOperation = "copy";
			silhouette.drawImage(layer.canvas, 0, 0);
			silhouette.globalCompositeOperation = "source-in";
			silhouette.fillStyle = color;
			silhouette.fillRect(0, 0, width, height);
			const smallWidth = Math.ceil(width / spread);
			const smallHeight = Math.ceil(height / spread);
			small.imageSmoothingEnabled = true;
			small.imageSmoothingQuality = "high";
			small.clearRect(0, 0, small.canvas.width, small.canvas.height);
			small.drawImage(silhouette.canvas, 0, 0, smallWidth, smallHeight);
			context.imageSmoothingEnabled = true;
			context.globalAlpha = alpha * fade;
			context.drawImage(
				small.canvas,
				0,
				0,
				smallWidth,
				smallHeight,
				0,
				0,
				smallWidth * spread,
				smallHeight * spread,
			);
			context.imageSmoothingEnabled = false;
		};
		const [dark, middle, bright] = FLAMES[slot].map((name) => PALETTE[name]);
		const pulse = calm ? 0 : Math.sin(world.time * 9) * 0.06;
		paintGlow(middle, (calm ? 0.35 : 0.6) + pulse, 14);
		paintGlow(dark, 0.8, 4);
		context.globalAlpha = 0.76 * fade;
		context.drawImage(layer.canvas, 0, 0);
		context.globalCompositeOperation = "lighter";
		paintGlow(bright, (calm ? 0.08 : 0.2) + pulse, 7);
		context.globalCompositeOperation = "source-over";
		context.globalAlpha = 1;
		this.drawMotes(frame, dragon, head, fade);
	}

	private fit(width: number, height: number): void {
		for (const { canvas } of [this.layer, this.silhouette, this.small]) {
			if (canvas.width === width && canvas.height === height) continue;
			canvas.width = width;
			canvas.height = height;
		}
		this.layer.setTransform(1, 0, 0, 1, 0, 0);
		this.layer.clearRect(0, 0, width, height);
		this.layer.imageSmoothingEnabled = false;
	}

	private paintBody(frame: Frame, dragon: Dragon, head: number): void {
		const { layer } = this;
		const sheet = this.sheets[dragon.owner.slot];
		const { time } = frame.world;
		const at = (along: number) =>
			toScreen(frame, dragonPoint(dragon, along), heightAt(along, time));
		/** Fins stay on top whichever way it flies. */
		const flip = dragon.aimX - dragon.aimY < 0 ? -1 : 1;
		const angleAt = (along: number, reach: number) => {
			const [x0, y0] = at(along - reach);
			const [x1, y1] = at(along + reach);
			return Math.atan2(y1 - y0, x1 - x0);
		};
		const place = (along: number, reach: number, scale: number) => {
			const [x, y] = at(along);
			layer.setTransform(1, 0, 0, 1, x, y);
			layer.rotate(angleAt(along, reach));
			layer.scale(scale, scale * flip);
		};
		/** 0 at the neck, 1 at the tip of the tail. */
		const thickness = (back: number) => {
			const tail = clamp((back / DRAGON_LENGTH - 0.45) / 0.55, 0, 1);
			return NECK * (1 - tail ** 1.4 * 0.88);
		};

		for (let i = Math.floor(DRAGON_LENGTH / SLICE); i >= 0; i--) {
			const back = NECK_GAP + i * SLICE;
			const along = head - back;
			if (along < DRAGON_START) continue;
			for (const claw of CLAWS) {
				if (Math.abs(back - claw) > SLICE / 2) continue;
				place(along, 0.3, 1.5);
				drawPart(layer, sheet, CLAW, CLAW.pivotX, CLAW.pivotY - 8);
			}
			// Thin where it squeezes up out of the ground.
			const emerged = clamp((along - DRAGON_START) / 1.3, 0.15, 1) ** 0.6;
			place(along, 0.25, thickness(back) * emerged);
			// Slices overlap by a pixel or two, so bends never open gaps.
			const column = (((BODY.width - Math.floor(i * 0.87)) % BODY.width) + BODY.width) % BODY.width;
			const slice = Math.min(3, BODY.width - column);
			layer.drawImage(
				sheet,
				BODY.x + column,
				BODY.y,
				slice,
				BODY.height,
				-1.5,
				-BODY.pivotY,
				slice,
				BODY.height,
			);
		}
		if (head < DRAGON_START) return;
		// The head never tips far enough to be seen from above: its profile is what reads.
		const angle = angleAt(head, 0.5);
		const level = flip > 0 ? 0 : Math.PI;
		const tilt = Math.atan2(Math.sin(angle - level), Math.cos(angle - level));
		const [x, y] = at(head);
		layer.setTransform(1, 0, 0, 1, x, y);
		layer.rotate(level + clamp(tilt, -MOST_TILT, MOST_TILT));
		layer.scale(1, flip);
		drawPart(layer, sheet, HEAD, HEAD.pivotX, HEAD.pivotY);
	}

	private drawShadow(frame: Frame, dragon: Dragon, head: number): void {
		const tail = Math.max(DRAGON_START, head - DRAGON_LENGTH);
		for (let along = tail; along < head + 1; along += 0.35) {
			const [x, y] = toScreen(frame, dragonPoint(dragon, along));
			contactShadow(frame, x, y, 8);
		}
	}

	/** Small flames left standing along the path, dying down after the tail has gone. */
	private drawWisps(frame: Frame, dragon: Dragon, head: number): void {
		const [dark, middle, bright] = FLAMES[dragon.owner.slot];
		const { time } = frame.world;
		for (let along = DRAGON_START; along < Math.min(head, ARENA.radius * 2); along += 0.28) {
			const age = (head - along) / 16;
			if (age > 1) continue;
			const seed = Math.round(along * 100);
			const point = dragonPoint(dragon, along);
			const at = {
				x: point.x + (hash(seed, 1) - 0.5) * 1.7,
				y: point.y + (hash(seed, 2) - 0.5) * 1.7,
			};
			if (Math.hypot(at.x, at.y) > ARENA.radius - 0.2) continue;
			const [x, y] = toScreen(frame, at);
			const flicker = Math.floor(hash(seed, Math.floor(time * 10)) * 3);
			const tall = Math.round((1 - age) * (6 + hash(seed, 3) * 8)) + flicker;
			drawFlame(frame, x, y, tall, 3.4, dark);
			drawFlame(frame, x, y - 1, tall - 3, 2.4, middle);
			drawFlame(frame, x, y - 1, tall * 0.45, 1.3, bright);
		}
	}

	private drawMotes(frame: Frame, dragon: Dragon, head: number, fade: number): void {
		const [, middle, bright] = FLAMES[dragon.owner.slot];
		const { time } = frame.world;
		for (let i = 0; i < 46 * fade; i++) {
			const life = (time * (0.7 + hash(i, 5) * 0.6) + hash(i, 6)) % 1;
			const along = head - hash(i, 7) * DRAGON_LENGTH;
			if (along < DRAGON_START) continue;
			const [x, y] = toScreen(frame, dragonPoint(dragon, along), heightAt(along, time));
			const drift = (hash(i, 8) - 0.5) * 46 + Math.sin(life * 6 + i) * 3;
			const size = life < 0.5 ? 2 : 1;
			dot(frame, x + drift, y + 12 - life * 46, size, size, i % 3 ? bright : middle);
		}
	}
}

function drawPart(
	context: Context2D,
	sheet: HTMLCanvasElement,
	{ x, y, width, height }: Omit<typeof BODY, "pivotY">,
	pivotX: number,
	pivotY: number,
): void {
	context.drawImage(sheet, x, y, width, height, -pivotX, -pivotY, width, height);
}
