import type { FloatingText, Particle, ParticleKind } from "../types";
import { plotLine } from "./canvas";
import { dot, type Frame, toScreen } from "./frame";
import type { ColorName } from "./palette";

type Heat = [hot: ColorName, warm: ColorName, cool: ColorName];

const PARTICLE_COLORS: Record<ParticleKind, Heat> = {
	impact: ["w0", "d5", "d3"],
	hit: ["d5", "g2", "d2"],
	frost: ["w0", "f2", "f1"],
	gold: ["g3", "g2", "g1"],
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
