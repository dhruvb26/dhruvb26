import type { Move } from "../heroes/define";
import type { Fighter, MoveKind, World } from "../types";

/** Do the move, then start its cooldown. What it does is in the hero's own file for it. */
export function performMove(world: World, fighter: Fighter, kind: MoveKind): void {
	const move: Move = fighter.hero.moves[kind];
	move.perform(world, fighter, move.tune);
	const { cooldown } = move.tune;
	if (kind === "b") fighter.cdB = cooldown;
	else if (kind !== "special") fighter.cdA = cooldown;
	if (kind === "special") fighter.supers++;
	fighter.lastMove = { kind, at: world.time };
}
