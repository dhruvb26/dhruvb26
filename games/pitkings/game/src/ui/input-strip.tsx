import { chargeAmount } from "../game/engine/fighters";
import type { Game } from "../game/game";
import type { Fighter } from "../game/types";
import { Meter } from "./meter";
import { usePolled } from "./use-polled";

/** Stick, A and B exactly as the game reads them. */
export function InputStrip({ game }: { game: Game }) {
	const pad = usePolled(() => readPad(game.world.fighters[0]), 50);
	return (
		<div className="input-strip" aria-hidden>
			<div className="pad-stick">
				<i style={{ transform: `translate(${pad.stickX}px, ${pad.stickY}px)` }} />
			</div>
			<ButtonState name="A" {...pad.a} />
			<ButtonState name="B" {...pad.b} />
		</div>
	);
}

interface ButtonReading {
	down: boolean;
	amount: number;
	tone: "charge" | "muted" | "text";
	status: string;
}

function ButtonState({ name, down, amount, tone, status }: ButtonReading & { name: string }) {
	return (
		<div className="pad-button" data-down={down || undefined}>
			<b>{name}</b>
			<Meter amount={amount} tone={tone} />
			<em>{status}</em>
		</div>
	);
}

function readPad(fighter: Fighter) {
	const { input, cdB, char } = fighter;
	const travel = 11;
	const longestB = char.moves.b.cooldown;
	const b: ButtonReading = {
		down: input.b,
		amount: 1 - cdB / longestB,
		tone: cdB > 0 ? "muted" : "text",
		status: cdB > 0 ? `wait ${cdB.toFixed(1)}` : "ready",
	};
	// World directions back to screen directions.
	const stickX = Math.round(((input.moveX - input.moveY) / 2) * travel * Math.SQRT2);
	const stickY = Math.round(((input.moveX + input.moveY) / 2) * travel * Math.SQRT2);
	return { stickX, stickY, a: readA(fighter), b };
}

function readA(fighter: Fighter): ButtonReading {
	const { input, char, charging, charge, cdA } = fighter;
	if (!charging) {
		const longest = Math.max(char.moves.tap.cooldown, char.moves.hold.cooldown);
		return {
			down: input.a,
			amount: 1 - cdA / longest,
			tone: cdA > 0 ? "muted" : "text",
			status: cdA > 0 ? "wait" : "ready",
		};
	}
	const isHold = charge >= char.holdAt;
	const percent = Math.round(chargeAmount(fighter) * 100);
	const holdLabel = char.rootedWhileCharging ? `hold ${percent}%` : "hold";
	return {
		down: input.a,
		amount: charge / (char.holdAt + (char.rootedWhileCharging ? char.chargeTime : 0)),
		tone: "charge",
		status: isHold ? holdLabel : "tap",
	};
}
