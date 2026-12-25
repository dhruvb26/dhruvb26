import { type PointerEvent, useRef } from "react";
import type { Game } from "../game/game";
import type { Button, Controls } from "../game/input/controls";
import type { Fighter } from "../game/types";
import { useSettings } from "../settings";
import { usePolled } from "./use-polled";

/** How far the thumb must travel from the middle for full speed, in CSS pixels. */
const FULL_TILT = 50;
const NUB_TRAVEL = 40;

interface TouchControlsProps {
	game: Game;
	/** The settings preview only shows where everything sits. */
	isPreview?: boolean;
}

export function TouchControls({ game, isPreview = false }: TouchControlsProps) {
	const controls = isPreview ? null : game.controls;
	const stickSide = useSettings((settings) => settings.stickSide);
	return (
		<div className="touch" data-stick={stickSide} inert={!controls}>
			{controls ? <Stick controls={controls} /> : <StickRing />}
			<TouchButton controls={controls} button="a" />
			<TouchButton controls={controls} button="b" />
			<SuperButton controls={controls} game={game} />
		</div>
	);
}

const StickRing = () => (
	<div className="stick">
		<div className="nub" />
	</div>
);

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

export const isSuperReady = ({ special }: Fighter) => special >= 1;

/** Dim until the meter is full, then solid white. */
function SuperButton({ controls, game }: { controls: Controls | null; game: Game }) {
	const isReady = usePolled(() => isSuperReady(game.world.fighters[0]), 80);
	return <TouchButton controls={controls} button="special" label="S" isReady={isReady} />;
}

interface TouchButtonProps {
	controls: Controls | null;
	button: Button;
	label?: string;
	isReady?: boolean;
}

function TouchButton({ controls, button, label = button, isReady }: TouchButtonProps) {
	const release = () => controls?.setButton(button, false);
	return (
		<button
			type="button"
			className={isReady ? "touch-button pulse" : "touch-button"}
			data-button={button}
			data-ready={isReady || undefined}
			onPointerDown={(event) => {
				event.currentTarget.setPointerCapture(event.pointerId);
				controls?.setButton(button, true);
			}}
			onPointerUp={release}
			onPointerCancel={release}
		>
			{label.toUpperCase()}
		</button>
	);
}
