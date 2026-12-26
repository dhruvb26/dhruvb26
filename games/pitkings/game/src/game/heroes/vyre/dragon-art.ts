/**
 * The ghost dragon. One straight strip of body is bent along a spine that winds up out of the
 * planted egg, slice by slice; the head is a sprite of its own. It is painted into a layer first,
 * which lets the whole animal be see-through at once and gives it one halo.
 */
import { clamp, lerp } from "../../engine/math";
import {
	type Context2D,
	canvasFrom,
	context2d,
	createCanvas,
	loadImage,
} from "../../render/canvas";
import { dot, type Frame, toScreen } from "../../render/frame";
import { hash } from "../../render/noise";
import { PALETTE, tonesOf } from "../../render/palette";
import { SQUASH } from "../../render/view";
import type { Vec } from "../../types";
import type { Hero } from "../define";
import { drawConeMark, drawIce, paintFlame, smoothDragon } from "./breath-art";
import { breathAge, type Dragon, dragon as move } from "./dragon";
import dragonUrl from "./dragon.png";

/** Where the parts are in dragon.png, and the pixel each one turns around. */
const HEAD = { x: 0, y: 0, width: 97, height: 72, pivotX: 30, pivotY: 33 };
const BODY = { x: 0, y: 74, width: 90, height: 25, pivotY: 16 };
const CLAW = { x: 0, y: 101, width: 13, height: 21, pivotX: 7, pivotY: 5 };
/** The same parts for the character preview. */
export const DRAGON_PARTS = [
	{ name: "Head", ...HEAD },
	{ name: "Body", ...BODY },
	{ name: "Claw", ...CLAW },
];
/** Screen pixels between two slices of the body. */
const SLICE = 1.25;
/** Body width at the head and where it leaves the ground, compared with the strip in the picture. */
const NECK = 1.12;
const ROOT = 0.8;
/** Where the claws hang, in parts of the way from the ground to the head. */
const CLAWS = [0.42, 0.68];
/** The mouth, from the head's pivot. */
const MOUTH = { x: 46, y: 13 };
const MOST_TILT = 0.6;

/** One per outfit. */
type DragonSheets = [HTMLCanvasElement, HTMLCanvasElement];

/** It keeps its shading in every outfit, or its scales would be lost. */
export async function loadDragonSheets(outfits: Hero["outfits"]): Promise<DragonSheets> {
	const picture = canvasFrom(await loadImage(dragonUrl));
	const worn = ({ dye }: Hero["outfits"][number]) => dye?.(picture, true) ?? picture;
	return [worn(outfits[0]), worn(outfits[1])];
}

export class DragonPainter {
	private readonly layer = context2d(createCanvas(1, 1));
	private readonly silhouette = context2d(createCanvas(1, 1));
	private readonly small = context2d(createCanvas(1, 1));

	constructor(private readonly sheets: DragonSheets) {}

	/** What it takes care of among Vyre's effects. */
	readonly effects = {
		summonMark: drawConeMark,
		summon: (frame: Frame, dragon: Dragon) => this.draw(frame, dragon),
		standsInFront: (dragon: Dragon, at: Vec) => at.x + at.y > dragon.x + dragon.y,
	};

	private draw(frame: Frame, dragon: Dragon): void {
		const { windUp, rises, breathes, sinks } = move.tune;
		const it = smoothDragon(frame, dragon);
		drawIce(frame, dragon);
		if (it.age < windUp - rises) return;
		const { context, calm, world } = frame;
		const { width, height } = frame.view;
		const leaving = clamp((breathAge(it) - breathes) / sinks, 0, 1);
		const fade = 1 - leaving ** 2;

		const risen = clamp((it.age - windUp + rises) / (rises * 0.8), 0, 1);
		const out = (1 - (1 - risen) ** 3) * (1 - leaving ** 1.6);
		const stance = stanceOf(frame, it, out);

		// One colour, blurred by shrinking it: the glow. Dark first, so it stands off bright sand.
		const { layer, silhouette, small } = this;
		const paintGlow = (color: string, alpha: number, spread: number, fade = 1) => {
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
		const [dark, middle, bright] = tonesOf(it.owner).map((name) => PALETTE[name]);
		const pulse = calm ? 0 : Math.sin(world.time * 9) * 0.06;
		const drawFlame = () => {
			if (breathAge(it) < 0) return;
			this.fit(width, height);
			paintFlame(frame, layer, it, stance.mouth);
			context.globalAlpha = calm ? 0.7 : 0.84;
			context.drawImage(layer.canvas, 0, 0);
			context.globalCompositeOperation = "lighter";
			paintGlow(middle, calm ? 0.12 : 0.3, 10);
			context.globalCompositeOperation = "source-over";
			context.globalAlpha = 1;
		};
		// Breathing away from the viewer, the flame is on the far side of the head.
		const isAway = Math.cos(it.angle) + Math.sin(it.angle) < -0.3;
		if (isAway) drawFlame();
		this.fit(width, height);
		this.paintDragon(it, stance);
		paintGlow(middle, (calm ? 0.35 : 0.6) + pulse, 14, fade);
		paintGlow(dark, 0.8, 4, fade);
		context.globalAlpha = 0.8 * fade;
		context.drawImage(layer.canvas, 0, 0);
		context.globalCompositeOperation = "lighter";
		paintGlow(bright, (calm ? 0.08 : 0.2) + pulse, 7, fade);
		context.globalCompositeOperation = "source-over";
		context.globalAlpha = 1;
		drawMotes(frame, it, fade);
		if (!isAway) drawFlame();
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

	private paintDragon(it: Dragon, { spine, length, head, flip, tilt }: Stance): void {
		const { layer } = this;
		const sheet = this.sheets[it.owner.slot];
		const slices: (Joint & { part: number; index: number })[] = [];
		for (let index = 0; index * SLICE < length; index++) {
			slices.push({ ...jointAt(spine, length - index * SLICE), index, part: 0 });
		}
		for (const slice of slices)
			slice.part = slice.along / Math.max(1, spine[spine.length - 1].along);
		// The far side of the coil first. Slices next to each other keep their order.
		slices.sort((a, b) => a.depth - b.depth || b.index - a.index);
		for (const { x, y, angle, part, index } of slices) {
			const width = ROOT + (NECK - ROOT) * clamp(part * 1.4, 0, 1);
			// Its back is always up; where it turns over it twists through its narrow side.
			const lean = Math.cos(angle) * 2.2;
			const twist = (lean < 0 ? -1 : 1) * clamp(Math.abs(lean), 0.6, 1);
			const place = () => {
				layer.setTransform(1, 0, 0, 1, x, y);
				layer.rotate(angle);
			};
			for (const claw of CLAWS) {
				if (Math.abs(part * spine[spine.length - 1].along - claw * length) > SLICE / 2) continue;
				place();
				layer.scale(1.3, 1.3 * Math.sign(twist));
				drawPart(layer, sheet, CLAW, CLAW.pivotX, CLAW.pivotY - 6);
			}
			place();
			layer.scale(width, width * twist);
			const column = BODY.width - 3 - (Math.floor(index * 1.1) % (BODY.width - 3));
			const { height, pivotY } = BODY;
			layer.drawImage(sheet, BODY.x + column, BODY.y, 3, height, -1.5, -pivotY, 3, height);
		}

		layer.setTransform(1, 0, 0, 1, head.x, head.y);
		layer.rotate(tilt);
		layer.scale(flip, 1);
		drawPart(layer, sheet, HEAD, HEAD.pivotX, HEAD.pivotY);
	}
}

/** How it holds itself at this moment. */
interface Stance {
	spine: Joint[];
	/** Pixels of the spine that are out of the ground. */
	length: number;
	head: Joint;
	/** -1 when it looks left. */
	flip: 1 | -1;
	tilt: number;
	mouth: Vec;
}

/** `out` says how much of it has left the ground, 0 to 1. */
function stanceOf(frame: Frame, it: Dragon, out: number): Stance {
	const spine = spineOf(frame, it);
	const length = spine[spine.length - 1].along * out;
	const head = jointAt(spine, length);
	const aheadX = Math.cos(it.angle) - Math.sin(it.angle);
	const aheadY = (Math.cos(it.angle) + Math.sin(it.angle)) * SQUASH;
	const flip = aheadX < 0 ? -1 : 1;
	// It looks up while it climbs, then down its nose at what it is about to burn. It never tips
	// far enough to be seen from above: its profile is what reads.
	const climbing = 1 - clamp((out - 0.6) / 0.4, 0, 1);
	const down = Math.atan2(aheadY, Math.abs(aheadX)) * 0.7 + 0.28 - climbing * 1.1;
	const tilt = clamp(down, -1.1, MOST_TILT) * flip;
	const { x, y } = MOUTH;
	const mouth = {
		x: head.x + Math.cos(tilt) * x * flip - Math.sin(tilt) * y,
		y: head.y + Math.sin(tilt) * x * flip + Math.cos(tilt) * y,
	};
	return { spine, length, head, flip, tilt, mouth };
}

/** A point on the dragon's spine, on screen. */
interface Joint extends Vec {
	/** Pixels from where it leaves the ground. */
	along: number;
	/** Which way the body runs here. */
	angle: number;
	/** Larger is nearer to the viewer. */
	depth: number;
}

const JOINTS = 64;
/** The part of the spine that is wound round the hole; the rest is neck. */
const COILED = 0.56;

/** Up out of the egg in one turn, then a swan's neck that leans over the cone. */
function spineOf(frame: Frame, it: Dragon): Joint[] {
	const { time } = frame.world;
	const sway = Math.sin(time * 2.6);
	// It rears back just before the flame, and leans into it.
	const breath = breathAge(it);
	const rearing = clamp((breath + 0.3) / 0.2, 0, 1);
	const lunge = clamp((breath + 0.06) / 0.12, 0, 1);
	const forward = 0.7 - rearing * 0.6 + lunge * 1.1;
	const ahead = { x: Math.cos(it.angle), y: Math.sin(it.angle) };
	const head = {
		x: ahead.x * forward - ahead.y * sway * 0.12,
		y: ahead.y * forward + ahead.x * sway * 0.12,
		z: 4.1 + rearing * 0.35 - lunge * 0.8 + Math.sin(time * 3.7) * 0.08,
	};
	const coil = (part: number) => {
		const turn = it.angle + it.coils * (Math.PI * 0.9 + part * Math.PI * 2.1) + sway * 0.12;
		const wide = 0.1 + 0.95 * Math.sin(Math.PI * clamp(part * 0.8 + 0.06, 0, 1));
		return { x: Math.cos(turn) * wide, y: Math.sin(turn) * wide, z: part * 2 - 0.25 };
	};
	const end = coil(1);
	const before = coil(0.96);
	const pull = 14;
	const leaves = {
		x: end.x + (end.x - before.x) * pull,
		y: end.y + (end.y - before.y) * pull,
		z: end.z + 1.5,
	};
	const arrives = { x: head.x - ahead.x * 1.5, y: head.y - ahead.y * 1.5, z: head.z + 0.25 };
	const joints: Joint[] = [];
	for (let i = 0; i <= JOINTS; i++) {
		const t = i / JOINTS;
		let at = coil(t / COILED);
		if (t > COILED) {
			const b = (t - COILED) / (1 - COILED);
			const a = 1 - b;
			const mix = (axis: "x" | "y" | "z") =>
				a ** 3 * end[axis] +
				3 * a * a * b * leaves[axis] +
				3 * a * b * b * arrives[axis] +
				b ** 3 * head[axis];
			at = { x: mix("x"), y: mix("y"), z: mix("z") };
		}
		const [x, y] = toScreen(frame, { x: it.x + at.x, y: it.y + at.y }, at.z);
		joints.push({ x, y, along: 0, angle: 0, depth: at.x + at.y });
	}
	return measured(joints);
}

/** Fill in how far along every joint is and which way the body runs there. */
function measured(joints: Joint[]): Joint[] {
	joints.forEach((joint, i) => {
		const last = joints[Math.max(0, i - 1)];
		joint.along = last.along + Math.hypot(joint.x - last.x, joint.y - last.y);
	});
	joints.forEach((joint, i) => {
		const from = joints[Math.max(0, i - 3)];
		const to = joints[Math.min(joints.length - 1, i + 3)];
		joint.angle = Math.atan2(to.y - from.y, to.x - from.x);
	});
	return joints;
}

function jointAt(spine: Joint[], along: number): Joint {
	const next = Math.max(
		1,
		spine.findIndex((joint) => joint.along >= along),
	);
	const [a, b] = [spine[next - 1], spine[next]];
	const part = clamp((along - a.along) / (b.along - a.along || 1), 0, 1);
	const turn = Math.atan2(Math.sin(b.angle - a.angle), Math.cos(b.angle - a.angle));
	return {
		x: lerp(a.x, b.x, part),
		y: lerp(a.y, b.y, part),
		along,
		angle: a.angle + turn * part,
		depth: lerp(a.depth, b.depth, part),
	};
}

/** Cold sparks rising all around it. */
function drawMotes(frame: Frame, it: Dragon, fade: number): void {
	const [, middle, bright] = tonesOf(it.owner);
	const [x, y] = toScreen(frame, it);
	const { time } = frame.world;
	for (let i = 0; i < 34 * fade; i++) {
		const life = (time * (0.6 + hash(i, 5) * 0.6) + hash(i, 6)) % 1;
		const angle = hash(i, 7) * Math.PI * 2 + life * 2;
		const size = life < 0.5 ? 2 : 1;
		const away = 14 + hash(i, 8) * 34;
		dot(
			frame,
			x + Math.cos(angle) * away,
			y + Math.sin(angle) * away * SQUASH - life * 95,
			size,
			size,
			i % 3 ? bright : middle,
		);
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
