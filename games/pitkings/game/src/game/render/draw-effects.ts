import type { FloatingText, Particle, ParticleKind, Ring } from "../types";
import { STAGE } from "./arena/stage";
import { plotLine } from "./canvas";
import { dot, type Frame, pixelRing, stageCorner, toScreen } from "./frame";
import { hash } from "./noise";
import type { ColorName } from "./palette";
import { ACROSS, SQUASH } from "./view";

type Heat = [hot: ColorName, warm: ColorName, cool: ColorName];

const PARTICLE_COLORS: Record<ParticleKind, Heat> = {
	impact: ["w0", "d5", "d3"],
	hit: ["d5", "g2", "d2"],
	debris: ["k2", "k1", "k0"],
	shot: ["w0", "v2", "v1"],
	dust: ["a7", "a5", "a3"],
};

export function drawParticle(frame: Frame, particle: Particle): void {
	const { life, size, vx, vy, vz } = particle;
	const [x, y] = toScreen(frame, particle, Math.max(0, particle.z));
	const [hot, warm, cool] = PARTICLE_COLORS[particle.kind];
	const pixels = size > 0.12 && life > 0.15 ? 3 : size > 0.08 && life > 0.1 ? 2 : 1;
	const tail = Math.max(1, pixels - 1);
	dot(frame, x - (vx - vy) * 0.25, y - (vx + vy) * 0.12 + vz * 0.25, tail, tail, cool);
	dot(frame, x, y, pixels, pixels, life > 0.3 ? hot : life > 0.14 ? warm : cool);
}

/** Smallest difference between two angles. */
const angleBetween = (a: number, b: number) => {
	const turn = Math.PI * 2;
	return Math.abs(((((a - b) % turn) + turn * 1.5) % turn) - Math.PI);
};

export function drawShockRing(frame: Frame, ring: Ring): void {
	const progress = ring.age / ring.life;
	const eased = 1 - (1 - progress) ** 2;
	const radius = ring.radiusFrom + (ring.radiusTo - ring.radiusFrom) * eased;
	const [x, y] = toScreen(frame, ring);
	const reach = radius * ACROSS;

	// Angles are measured on the ground plane, so the drawn arc matches the rule exactly.
	const middle = Math.atan2(ring.aimY + ring.aimX, ring.aimX - ring.aimY);
	const halfArc = (ring.arcDeg * Math.PI) / 360;
	const isFull = ring.arcDeg >= 360;
	const inArc = (angle: number) => isFull || angleBetween(angle, middle) < halfArc;
	const cool: ColorName = isFull ? "d2" : "d3";
	const thickness = progress < 0.5 ? 4 : progress < 0.8 ? 3 : 2;
	/** Breaks up into dashes as it fades. */
	const breaking = (angle: number, i: number) =>
		inArc(angle) && (progress < 0.55 || hash(i >> 2, 9) > (progress - 0.55) * 1.9);
	const sparse = (angle: number, i: number) =>
		inArc(angle) && hash(i >> 2, 8) > 0.35 + progress * 0.5;

	pixelRing(frame, x, y, reach * 0.8, cool, 2, sparse);
	pixelRing(frame, x, y + 2, reach + 1, "b1", thickness, breaking);
	pixelRing(frame, x, y, reach * 0.92, "g2", thickness, breaking);
	pixelRing(frame, x, y, reach, "w0", Math.max(1, thickness - 1), breaking);

	// Sand kicked up along the front.
	const grains = isFull ? 34 : 13;
	const length = Math.round((1 - progress) * 6);
	for (let i = 0; i < grains; i++) {
		const angle = isFull
			? (i / grains) * Math.PI * 2
			: middle + (i / (grains - 1) - 0.5) * 2 * halfArc;
		const outward = reach * (1.04 + hash(i, 10) * 0.16);
		const grainX = x + Math.cos(angle) * outward;
		const grainY = y + Math.sin(angle) * outward * SQUASH - length;
		dot(frame, grainX, grainY, 1, length + 1, i % 3 ? "a5" : "a7");
	}
}

/** The star that pops where a hit lands, for its first moments. */
export function drawHitStar(frame: Frame, text: FloatingText): void {
	const showFor = 0.18;
	const age = 0.7 - text.life;
	if (text.kind !== "hit" || age >= showFor) return;
	const progress = age / showFor;
	const [x, y] = toScreen(frame, text, 1.1);
	const reach = Math.round(6 + progress * 12);
	for (let i = 0; i < 8; i++) {
		const angle = (i * Math.PI) / 4 + 0.3;
		const isShort = i % 2 === 1;
		const outer = reach * (isShort ? 0.65 : 1);
		const inner = outer * (0.25 + progress * 0.6);
		plotLine(
			x + Math.cos(angle) * inner,
			y + Math.sin(angle) * inner,
			x + Math.cos(angle) * outer,
			y + Math.sin(angle) * outer,
			(px, py, index) => {
				const size = index < 4 && progress < 0.5 ? 2 : 1;
				dot(frame, px, py, size, size, index < 3 ? "w0" : isShort ? "d3" : "g2");
			},
		);
	}
	if (progress < 0.4) {
		dot(frame, x - 3, y - 2, 7, 5, "w0");
		dot(frame, x - 2, y - 3, 5, 7, "w0");
	}
}

/** Dust drifting down through the beam of light painted in the picture. */
export function drawMotes(frame: Frame): void {
	const { time } = frame.world;
	const { left, top } = stageCorner(frame);
	const count = 46;
	for (let i = 0; i < count; i++) {
		const life = (time * (0.025 + hash(i, 121) * 0.035) + hash(i, 122)) % 1;
		const depth = life * 170;
		// The beam is 146 px to either side at the top and narrows by a quarter on the way down.
		const halfBeam = 146 - depth * 0.24;
		const sway = Math.sin(time * 0.5 + i) * 6;
		const x = STAGE.centreX - 16 + (hash(i, 123) * 2 - 1) * halfBeam + sway;
		const twinkle = Math.sin(life * Math.PI) * (0.6 + 0.4 * Math.sin(time * 2 + i * 1.7));
		if (twinkle < 0.35) continue;
		const isNear = i % 6 === 0;
		const size = isNear ? 2 : 1;
		dot(frame, left + x, top + depth, size, size, twinkle > 0.75 ? "a7" : "a5");
	}
}
