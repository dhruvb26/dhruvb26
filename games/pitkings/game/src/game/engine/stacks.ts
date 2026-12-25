import type { Stack, World } from "../types";
import { burst } from "./effects";

export function removeStack(world: World, stack: Stack): void {
	world.stacks = world.stacks.filter((other) => other !== stack);
}

/** Take a stack down in a puff of splinters. */
export function crumbleStack(world: World, stack: Stack): void {
	removeStack(world, stack);
	burst(world, { x: stack.x, y: stack.y, z: 0.6 }, 8, "debris");
}

export function updateStacks(world: World, dt: number): void {
	for (const stack of world.stacks) {
		stack.life -= dt;
		stack.hitFlash = Math.max(0, stack.hitFlash - dt);
		if (stack.life <= 0) crumbleStack(world, stack);
	}
}
