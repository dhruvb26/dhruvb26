import { dot, type Frame } from "../../render/frame";
import { hash } from "../../render/noise";
import { STAGE } from "./stage";

/** Dust and pollen drifting across the sunny sand. */
export function drawMotes(frame: Frame): void {
	const { view, world } = frame;
	const { time } = world;
	const count = 34;
	for (let i = 0; i < count; i++) {
		const life = (time * (0.03 + hash(i, 121) * 0.04) + hash(i, 122)) % 1;
		const twinkle = Math.sin(life * Math.PI) * (0.6 + 0.4 * Math.sin(time * 2 + i * 1.7));
		if (twinkle < 0.4) continue;
		// The breeze blows them to the right, rising a little on the warm air.
		const x = (hash(i, 123) * 1.3 - 0.8 + life * 0.5) * STAGE.radiusX;
		const y = (hash(i, 124) * 1.8 - 0.8 - life * 0.25) * STAGE.radiusY;
		const sway = Math.sin(time * 0.7 + i) * 5;
		const size = i % 7 === 0 ? 2 : 1;
		dot(frame, view.centreX + x, view.centreY + y + sway, size, size, twinkle > 0.75 ? "w0" : "a7");
	}
}
