import { type CSSProperties, type PointerEvent, useRef } from "react";
import type { Button, Controls } from "../game/input/controls";
import { useSettings } from "../settings";

/** How far the thumb must travel from the middle for full speed, in CSS pixels. */
const FULL_TILT = 50;
const NUB_TRAVEL = 40;

/** Button size 5 is the designed size; each step adds or removes 6%. */
const buttonScale = (size: number) => 0.7 + size * 0.06;

/** `controls` is null in the settings preview, which only shows where everything sits. */
export function TouchControls({ controls }: { controls: Controls | null }) {
	const { stickSide, buttonSize } = useSettings();
	const style: CSSProperties & Record<"--button-scale", number> = {
		"--button-scale": buttonScale(buttonSize),
	};
	return (
		<div className="touch" data-stick={stickSide} style={style} inert={!controls}>
			{controls ? <Stick controls={controls} /> : <StickRing />}
			<TouchButton controls={controls} button="a" />
			<TouchButton controls={controls} button="b" />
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

function TouchButton({ controls, button }: { controls: Controls | null; button: Button }) {
	const release = () => controls?.setButton(button, false);
	return (
		<button
			type="button"
			className="touch-button"
			data-button={button}
			onPointerDown={(event) => {
				event.currentTarget.setPointerCapture(event.pointerId);
				controls?.setButton(button, true);
			}}
			onPointerUp={release}
			onPointerCancel={release}
		>
			{button.toUpperCase()}
		</button>
	);
}
