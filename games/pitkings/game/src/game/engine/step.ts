import type { Input, World } from "../types";
import { updateBot } from "./bot";
import { updateDragons } from "./dragon";
import { updateEffects } from "./effects";
import { updateFighter } from "./fighters";
import { updateShots } from "./shots";
import { idleInput } from "./world";

/** The simulation always advances in steps of this many seconds, whatever the refresh rate. */
export const STEP = 1 / 60;

/** Advance the whole fight by one step. Pure game logic: no DOM, no drawing. */
export function step(world: World, playerInput: Input, dt: number = STEP): void {
	world.time += dt;
	rememberPositions(world);
	updateEffects(world, dt);
	if (!world.running) return;
	if (world.freeze > 0) {
		world.freeze -= dt;
		return;
	}

	world.clock += dt;
	for (const fighter of world.fighters) {
		if (!fighter.isBot) fighter.input = playerInput;
		else if (world.practice && world.rivalMode === "still") fighter.input = idleInput();
		else updateBot(world, fighter, dt);
	}
	// Whoever moves first is at a slight disadvantage, so take turns.
	const [first, second] = world.fighters;
	const isEven = Math.round(world.clock / STEP) % 2 === 0;
	for (const fighter of isEven ? [first, second] : [second, first]) {
		updateFighter(world, fighter, dt);
	}
	updateShots(world, dt);
	updateDragons(world, dt);

	if (world.endTimer > 0) {
		world.endTimer -= dt;
		if (world.endTimer <= 0) world.running = false;
	}
}

function rememberPositions({ fighters, shots }: World): void {
	for (const { previous, x, y, z } of fighters) Object.assign(previous, { x, y, z });
	for (const { previous, x, y } of shots) Object.assign(previous, { x, y });
}
