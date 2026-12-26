/** Everything on and over the sand around the planted egg: the marked cone, the flame, the ice. */
import { clamp, lerp } from "../../engine/math";
import { STEP } from "../../engine/step";
import {
	type Context2D,
	context2d,
	createCanvas,
	ellipseSpans,
	plotLine,
} from "../../render/canvas";
import { contactShadow, dot, type Frame, pixelRing, toScreen } from "../../render/frame";
import { hash } from "../../render/noise";
import { type ColorName, PALETTE, tonesOf } from "../../render/palette";
import { PLATFORM } from "../../rules";
import type { Vec } from "../../types";
import { breathAge, type Dragon, flameReach, dragon as move } from "./dragon";
import { drawEgg, drawGlow } from "./egg";

const OPENS = (move.tune.opens / 180) * Math.PI;
/** Edges and arcs of the cone are drawn in this many steps from one side to the other. */
const FAN = 26;

/** The dragon as it is at this moment between two steps of the simulation. */
export const smoothDragon = (frame: Frame, dragon: Dragon): Dragon => ({
	...dragon,
	age: dragon.age + (frame.blend - 1) * STEP,
});

const pointAt = ({ x, y }: Vec, angle: number, away: number): Vec => ({
	x: x + Math.cos(angle) * away,
	y: y + Math.sin(angle) * away,
});

/** Metres to the edge of the sand in this direction. */
function toRim({ x, y }: Vec, angle: number): number {
	const radius = PLATFORM.radius - 0.2;
	const along = x * Math.cos(angle) + y * Math.sin(angle);
	return -along + Math.sqrt(Math.max(0, along ** 2 + radius ** 2 - x ** 2 - y ** 2));
}

/** What the sand shows of the super before anything rises from it. */
export function drawConeMark(frame: Frame, dragon: Dragon): void {
	const it = smoothDragon(frame, dragon);
	if (breathAge(it) < move.tune.breathes) drawCone(frame, it);
	drawPlanting(frame, it);
}

/** Everything the flame is going to cover, filling up from the egg until the moment it comes. */
function drawCone(frame: Frame, it: Dragon): void {
	const { windUp } = move.tune;
	const { context, world } = frame;
	const [dark, middle, bright] = tonesOf(it.owner);
	const opened = clamp(it.age / 0.25, 0, 1);
	const angles = Array.from({ length: FAN + 1 }, (_, i) => it.angle + (i / FAN - 0.5) * 2 * OPENS);
	const reaches = angles.map((angle) =>
		Math.min(opened * move.tune.reaches, flameReach(world, it, angle), toRim(it, angle)),
	);
	const fill = (front: number, alpha: number) => {
		context.globalAlpha = alpha;
		context.fillStyle = PALETTE[dark];
		context.beginPath();
		context.moveTo(...toScreen(frame, it));
		angles.forEach((angle, i) => {
			context.lineTo(...toScreen(frame, pointAt(it, angle, Math.min(front, reaches[i]))));
		});
		context.fill();
		context.globalAlpha = 1;
	};
	fill(move.tune.reaches, 0.2);
	const filled = clamp(it.age / windUp, 0, 1);
	const front = filled * Math.max(...reaches);
	fill(front, 0.22);

	// All the way round, first dark and then light, so no stretch covers the one before it.
	const outline = [it, ...angles.map((angle, i) => pointAt(it, angle, reaches[i])), it];
	const crawl = Math.floor(world.time * 26);
	for (const isLight of [false, true]) {
		for (let i = 1; i < outline.length; i++) {
			const [x0, y0] = toScreen(frame, outline[i - 1]);
			const [x1, y1] = toScreen(frame, outline[i]);
			plotLine(x0, y0, x1, y1, (x, y, index) => {
				const isDash = (((index - crawl) % 9) + 9) % 9 < 5;
				if (isLight) dot(frame, x - 1, y - 1, 2, 2, isDash ? bright : middle);
				else dot(frame, x - 1, y, 3, 2, "n1");
			});
		}
	}
	// The front of the filling, so you can see how much time is left.
	if (filled < 1 && filled > 0.05) {
		for (let i = 0; i <= 60; i++) {
			const angle = it.angle + (i / 60 - 0.5) * 2 * OPENS;
			if (reaches[Math.round((i / 60) * FAN)] < front) continue;
			const [x, y] = toScreen(frame, pointAt(it, angle, front));
			dot(frame, x, y, 2, 1, middle);
		}
	}
}

/** The egg goes into the sand, the sand splits, and the hole stays while the dragon is out. */
function drawPlanting(frame: Frame, it: Dragon): void {
	const { windUp, rises, breathes, sinks } = move.tune;
	const [x, y] = toScreen(frame, it);
	const bursts = windUp - rises;
	const left = breathes + sinks - breathAge(it);
	const open = clamp(left / 0.3, 0, 1);
	const split = clamp((it.age - 0.12) / (bursts - 0.12), 0, 1) * open;

	// Cracks run out from the egg, dark in the sand with light coming up through them.
	for (let i = 0; i < 9; i++) {
		const heading = (i / 9) * Math.PI * 2 + hash(i, 3) * 0.5;
		let at: Vec = it;
		const length = Math.round((5 + hash(i, 4) * 5) * split);
		for (let piece = 0; piece < length; piece++) {
			const angle = heading + (hash(i, piece, 5) - 0.5) * 1.7;
			const next = pointAt(at, angle, 0.22);
			if (Math.hypot(next.x, next.y) > PLATFORM.radius - 0.2) break;
			const isTip = piece > length - 3;
			const [x0, y0] = toScreen(frame, at);
			const [x1, y1] = toScreen(frame, next);
			plotLine(x0, y0, x1, y1, (px, py) => {
				dot(frame, px - 1, py, isTip ? 2 : 3, isTip ? 1 : 2, "g0");
				dot(frame, px, py, 1, 1, piece < length * 0.6 ? "g3" : "g2");
			});
			at = next;
		}
	}
	if (it.age < bursts) {
		const pressed = clamp((it.age - 0.1) / (bursts - 0.1), 0, 1);
		contactShadow(frame, x, y, 9);
		drawGlow(frame, x, y - 4, 10 + pressed * 16, 0.5 + pressed * 0.5);
		drawEgg(frame, x, y + 2, 0.75 + pressed * 0.25, pressed * 10);
		return;
	}
	const size = 15 * clamp((it.age - bursts) / 0.12, 0, 1) * open;
	if (size < 2) return;
	contactShadow(frame, x, y, size + 3);
	ellipseSpans(x, y, size, size * 0.67, (left, row, width) =>
		dot(frame, left, row, width, 1, "n1"),
	);
	const crawl = Math.floor(frame.world.time * 14);
	pixelRing(frame, x, y, size + 1, "g1", 3);
	pixelRing(frame, x, y, size, "g3", 1, (_, i) => ((i >> 2) + crawl) % 4 !== 0);
}

/** One tongue of flame lives this long: with its speed that makes the length of the cone. */
const TONGUE_LIFE = move.tune.reaches / move.tune.flies;
const TONGUES_PER_SECOND = 300;
/** The mouth hangs this many metres in front of the egg, so that is where the flame comes down. */
const MOUTH_AHEAD = 2.6;

interface Tongue extends Vec {
	/** 0 at the mouth, 1 at the end of its life. */
	life: number;
	/** Half its width at the root. */
	size: number;
	/** Unit direction it licks in, on screen. */
	aheadX: number;
	aheadY: number;
}

/** Tongues leave the mouth, come down to the sand and roll out over the cone. */
function tonguesOf(frame: Frame, it: Dragon, mouth: Vec): Tongue[] {
	const { breathes, flies } = move.tune;
	const now = breathAge(it);
	const tongues: Tongue[] = [];
	const first = Math.max(0, Math.ceil((now - TONGUE_LIFE) * TONGUES_PER_SECOND));
	const last = Math.min(breathes, now) * TONGUES_PER_SECOND;
	for (let i = first; i < last; i++) {
		const age = now - i / TONGUES_PER_SECOND;
		// Spread evenly from edge to edge, in an order that never looks like a sweep.
		const side = ((i * 0.618) % 1) * 2 - 1;
		const angle = it.angle + side * OPENS * 0.93;
		const reach = flameReach(frame.world, it, angle);
		const away = age * flies;
		// Against the column it piles up instead of passing through.
		if (away > reach + 0.6) continue;
		const height = 0.3 + hash(i, 4) * 0.35;
		const at = (metres: number): Vec => {
			const down = clamp((metres / flies / TONGUE_LIFE) * 2.4, 0, 1);
			const landed = down * down * (3 - 2 * down);
			const wave = Math.sin(metres * 2.2 - now * 16 + i) * 0.05;
			const ahead = MOUTH_AHEAD + metres * (1 - MOUTH_AHEAD / move.tune.reaches);
			const [x, y] = toScreen(
				frame,
				pointAt(it, angle + wave * landed, Math.min(ahead, reach)),
				height,
			);
			return { x: lerp(mouth.x, x, landed), y: lerp(mouth.y, y, landed) };
		};
		const here = at(away);
		const next = at(away + 0.5);
		const length = Math.hypot(next.x - here.x, next.y - here.y) || 1;
		const life = age / TONGUE_LIFE;
		tongues.push({
			...here,
			life,
			size: (3 + life * 8.5) * (0.65 + hash(i, 5) * 0.7) * clamp((1 - life) * 3.5, 0, 1),
			aheadX: (next.x - here.x) / length,
			aheadY: (next.y - here.y) / length - 0.12,
		});
	}
	return tongues;
}

/** A tongue is a row of shrinking blobs that ends in a point. */
const LICKS = [0, 0.7, 1.3, 1.85, 2.3, 2.7];

const blobs = new Map<string, HTMLCanvasElement>();

/** A flat round spot, painted once for every size and colour: a breath is made of thousands. */
function blobOf(color: ColorName, radius: number): HTMLCanvasElement {
	const key = `${color}${radius}`;
	const known = blobs.get(key);
	if (known) return known;
	const blob = createCanvas(radius * 2, radius * 2);
	const context = context2d(blob);
	context.fillStyle = PALETTE[color];
	ellipseSpans(radius, radius, radius, Math.max(1, radius * 0.8), (left, row, width) =>
		context.fillRect(left, row, width, 1),
	);
	blobs.set(key, blob);
	return blob;
}

/** Paints the flame into `layer`: colour by colour, so the tongues melt into one body. */
export function paintFlame(frame: Frame, layer: Context2D, dragon: Dragon, mouth: Vec): void {
	const tongues = tonguesOf(frame, dragon, mouth);
	const [dark, middle, bright] = tonesOf(dragon.owner);
	const coats = [
		{ color: dark, scale: 1, rim: 1.4, until: 1 },
		{ color: middle, scale: 1, rim: 0, until: 1 },
		{ color: bright, scale: 0.66, rim: 0, until: 0.85 },
		{ color: "w0", scale: 0.36, rim: 0, until: 0.55 },
	] as const;
	for (const { color, scale, rim, until } of coats) {
		for (const { x, y, life, size, aheadX, aheadY } of tongues) {
			if (life > until) continue;
			LICKS.forEach((out, i) => {
				const radius = size * scale * (1 - i / LICKS.length) + rim;
				if (radius < 0.8) return;
				const along = out * size * (0.6 + scale * 0.6);
				const half = Math.max(1, Math.round(radius));
				const left = Math.round(x + aheadX * along) - half;
				layer.drawImage(blobOf(color, half), left, Math.round(y + aheadY * along) - half);
			});
		}
	}
}

const CRYSTALS = 150;
/** When the flame reached each crystal's spot, by dragon. */
const frozenAt = new WeakMap<Dragon["advance"], number[]>();

/** Ice left standing where the flame has been, until the dragon is gone. */
export function drawIce(frame: Frame, dragon: Dragon): void {
	const { flies, breathes, sinks } = move.tune;
	const it = smoothDragon(frame, dragon);
	const breath = breathAge(it);
	if (breath < 0) return;
	const frozen = frozenAt.get(dragon.advance) ?? [];
	frozenAt.set(dragon.advance, frozen);
	const [dark, middle, bright] = tonesOf(it.owner);
	const melted = clamp((breath - breathes) / sinks, 0, 1);
	const spots: { at: Vec; grown: number; seed: number }[] = [];
	for (let i = 0; i < CRYSTALS; i++) {
		// The spots lie in a wider fan around where the egg points, and do not turn with the breath.
		const angle = (hash(i, 21) * Math.PI) / 0.5;
		const away = 1.2 + Math.sqrt(hash(i, 22)) * move.tune.reaches;
		const aside = Math.abs(Math.atan2(Math.sin(angle - it.angle), Math.cos(angle - it.angle)));
		const isReached = aside < OPENS && away < breath * flies && breath < breathes;
		if (isReached && away < Math.min(flameReach(frame.world, it, angle), toRim(it, angle))) {
			frozen[i] ??= it.age;
		}
		if (frozen[i] === undefined) continue;
		const grown = clamp((it.age - frozen[i]) / 0.15, 0, 1) * (1 - melted);
		spots.push({ at: pointAt(it, angle, away), grown, seed: i });
	}
	spots.sort((a, b) => a.at.x + a.at.y - b.at.x - b.at.y);
	for (const { at, grown, seed } of spots) {
		const [x, y] = toScreen(frame, at);
		for (const [offset, share] of [
			[-3, 0.6],
			[3, 0.5],
			[0, 1],
		]) {
			const height = Math.round((5 + hash(seed, 6) * 7) * share * grown);
			for (let row = 0; row < height; row++) {
				const half = row < height * 0.6 ? 1 : 0;
				dot(frame, x + offset - half - 1, y - row, half * 2 + 3, 1, dark);
				dot(frame, x + offset - half, y - row, half * 2 + 1, 1, middle);
				dot(frame, x + offset - half, y - row, 1, 1, bright);
			}
		}
	}
}
