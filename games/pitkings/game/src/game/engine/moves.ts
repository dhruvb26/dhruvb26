/** What each button does. The numbers are in rules.ts; this file only turns them into actions. */
import { LATTU, MINAR } from "../rules";
import type { CharacterId, Fighter, HitPower, MoveKind, World } from "../types";
import { addShake } from "./effects";
import { aimDirection, shockwave } from "./hits";
import { lerp } from "./math";
import { crumbleStack } from "./stacks";

/** `charge` is 0..1 and only matters to hold moves. */
type MoveAction = (world: World, fighter: Fighter, charge: number) => void;

const blendPower = (from: HitPower, to: HitPower, amount: number): HitPower => ({
	damage: lerp(from.damage, to.damage, amount),
	base: lerp(from.base, to.base, amount),
	scale: lerp(from.scale, to.scale, amount),
});

export function toppleRange(charge: number): number {
	const [min, max] = MINAR.moves.hold.range;
	return lerp(min, max, charge);
}

const knock: MoveAction = (world, fighter) => {
	const { range, arcDeg, power } = MINAR.moves.tap;
	shockwave(world, fighter, { range, arcDeg, power, aim: aimDirection(world, fighter) });
};

const topple: MoveAction = (world, fighter, charge) => {
	const { power, shake } = MINAR.moves.hold;
	shockwave(world, fighter, {
		range: toppleRange(charge),
		arcDeg: 360,
		aim: { x: fighter.faceX, y: fighter.faceY },
		power: blendPower(power[0], power[1], charge),
	});
	addShake(world, lerp(shake[0], shake[1], charge));
};

const raiseStack: MoveAction = (world, fighter) => {
	const { maxStanding, distance, radius, life, hp } = MINAR.moves.b;
	const mine = world.stacks.filter((stack) => stack.owner === fighter);
	if (mine.length >= maxStanding) crumbleStack(world, mine[0]);
	world.stacks.push({
		x: fighter.x + fighter.faceX * distance,
		y: fighter.y + fighter.faceY * distance,
		radius,
		life,
		hp,
		owner: fighter,
		hitFlash: 0.2,
	});
};

const throwShot =
	(kind: "top" | "ripcord"): MoveAction =>
	(world, fighter) => {
		const { speed, radius, life, power } = kind === "top" ? LATTU.moves.tap : LATTU.moves.hold;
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

const spin: MoveAction = (_, fighter) => {
	const { speed, duration, airLift } = LATTU.moves.b;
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

const ACTIONS: Record<CharacterId, Record<MoveKind, MoveAction>> = {
	minar: { tap: knock, hold: topple, b: raiseStack },
	lattu: { tap: throwShot("top"), hold: throwShot("ripcord"), b: spin },
};

export function performMove(world: World, fighter: Fighter, kind: MoveKind, charge = 0): void {
	ACTIONS[fighter.char.id][kind](world, fighter, charge);
	const { cooldown } = fighter.char.moves[kind];
	if (kind === "b") fighter.cdB = cooldown;
	else fighter.cdA = cooldown;
	fighter.lastMove = { kind, at: world.time };
}
