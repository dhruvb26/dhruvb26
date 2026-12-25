/** What each button does. The numbers are in rules.ts; this file only turns them into actions. */
import { VYRE } from "../rules";
import type { Fighter, MoveKind, World } from "../types";
import { summonDragon } from "./dragon";
import { aimDirection } from "./hits";

type MoveAction = (world: World, fighter: Fighter) => void;

const throwShot =
	(kind: "bolt" | "cord"): MoveAction =>
	(world, fighter) => {
		const { speed, radius, life, power } = kind === "bolt" ? VYRE.moves.tap : VYRE.moves.hold;
		const aim = aimDirection(world, fighter);
		const x = fighter.x + aim.x * 0.7;
		const y = fighter.y + aim.y * 0.7;
		world.shots.push({
			kind,
			owner: fighter,
			x,
			y,
			previous: { x, y },
			vx: aim.x * speed,
			vy: aim.y * speed,
			radius,
			life,
			power,
		});
	};

const flashStep: MoveAction = (_, fighter) => {
	const { speed, duration, airLift } = VYRE.moves.b;
	const { moveX, moveY } = fighter.input;
	const tilt = Math.hypot(moveX, moveY);
	if (tilt >= 0.2) {
		fighter.faceX = moveX / tilt;
		fighter.faceY = moveY / tilt;
	}
	fighter.dash = {
		timeLeft: duration,
		vx: fighter.faceX * speed,
		vy: fighter.faceY * speed,
		hit: false,
	};
	if (fighter.falling) {
		fighter.vz = airLift;
		fighter.airUsed = true;
	}
};

const ACTIONS: Record<MoveKind, MoveAction> = {
	tap: throwShot("bolt"),
	hold: throwShot("cord"),
	b: flashStep,
	special: summonDragon,
};

export function performMove(world: World, fighter: Fighter, kind: MoveKind): void {
	ACTIONS[kind](world, fighter);
	const { cooldown } = fighter.char.moves[kind];
	if (kind === "b") fighter.cdB = cooldown;
	else if (kind !== "special") fighter.cdA = cooldown;
	fighter.lastMove = { kind, at: world.time };
}
