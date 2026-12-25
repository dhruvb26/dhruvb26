/** How the painted spotlight falls on whatever stands on the platform. */
import { ARENA } from "../../rules";

/** Light levels a sprite can have, from the warm middle of the pool to the depths of the pit. */
export type Shade = 0 | 1 | 2 | 3 | 4;
export const IN_THE_PIT: Shade = 4;

/** The pool is centred on the platform; `x` and `y` are in metres. */
export function shadeAt(x: number, y: number): Shade {
	const outward = Math.hypot(x, y) / ARENA.radius;
	if (outward < 0.42) return 0;
	if (outward < 0.66) return 1;
	return outward < 0.86 ? 2 : 3;
}
