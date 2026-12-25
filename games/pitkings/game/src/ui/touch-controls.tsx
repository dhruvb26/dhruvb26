import { type CSSProperties, type PointerEvent, useRef } from "react";
import type { Game } from "../game/game";
import type { Controls } from "../game/input/controls";
import type { Insets } from "../game/render/view";
import type { Button } from "../game/types";
import { SETTINGS } from "../settings";
import { usePolled } from "./use-polled";

/** How far the thumb must travel from the middle for full speed, in CSS pixels. */
const FULL_TILT = 50;
const NUB_TRAVEL = 40;

/** Button size 5 is the designed size; each step adds or removes 6%. */
const BUTTON_SCALE = 0.7 + SETTINGS.buttonSize * 0.06;

interface TouchControlsProps {
	game: Game;
	/** Stay clear of a panel that covers this much of the screen. */
	covered?: Insets;
}

export function TouchControls({ game, covered }: TouchControlsProps) {
	const { controls } = game;
	const style = {
		"--button-scale": BUTTON_SCALE,
		"--covered-left": `${covered?.left ?? 0}px`,
		"--covered-bottom": `${covered?.bottom ?? 0}px`,
	} as CSSProperties;
	return (
		<div
			className="touch"
			style={style}
			data-stick={SETTINGS.stickSide}
			data-calm={SETTINGS.reduceFlashes || undefined}
		>
			<Stick controls={controls} />
			<TouchButton controls={controls} button="a" />
			<TouchButton controls={controls} button="b" />
			<SuperButton game={game} />
		</div>
	);
}

function Stick({ controls }: { controls: Controls }) {
	const nub = useRef<HTMLDivElement>(null);

	const tilt = (x: number, y: number) => {
		controls.setStick(x, y);
		// Moved directly: this runs on every pointer event and nothing else depends on it.
		if (nub.current) {
			nub.current.style.transform = `translate(${x * NUB_TRAVEL}px, ${y * NUB_TRAVEL}px)`;
		}
	};
	const follow = (event: PointerEvent<HTMLDivElement>) => {
		const box = event.currentTarget.getBoundingClientRect();
		const x = (event.clientX - box.left - box.width / 2) / FULL_TILT;
		const y = (event.clientY - box.top - box.height / 2) / FULL_TILT;
		const cap = Math.max(1, Math.hypot(x, y));
		tilt(x / cap, y / cap);
	};
	const release = () => tilt(0, 0);

	return (
		<div
			className="stick"
			onPointerDown={(event) => {
				event.currentTarget.setPointerCapture(event.pointerId);
				follow(event);
			}}
			onPointerMove={(event) => {
				if (event.buttons || event.pointerType === "touch") follow(event);
			}}
			onPointerUp={release}
			onPointerCancel={release}
		>
			<div ref={nub} className="nub" />
		</div>
	);
}

/** Dim until the meter is full, then solid white. */
function SuperButton({ game }: { game: Game }) {
	const isReady = usePolled(() => game.world.fighters[0].special >= 1, 80);
	return <TouchButton controls={game.controls} button="special" label="S" isReady={isReady} />;
}

interface TouchButtonProps {
	controls: Controls;
	button: Button;
	label?: string;
	isReady?: boolean;
}

function TouchButton({ controls, button, label = button, isReady }: TouchButtonProps) {
	const release = () => controls.setButton(button, false);
	return (
		<button
			type="button"
			className={isReady ? "touch-button pulse" : "touch-button"}
			data-button={button}
			data-ready={isReady || undefined}
			onPointerDown={(event) => {
				event.currentTarget.setPointerCapture(event.pointerId);
				controls.setButton(button, true);
			}}
			onPointerUp={release}
			onPointerCancel={release}
		>
			{label.toUpperCase()}
		</button>
	);
}
