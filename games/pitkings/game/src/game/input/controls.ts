/** Keyboard and touch, merged into the one Input the simulation reads. */
import type { Input } from "../types";

const KEYS = {
	left: ["KeyA", "ArrowLeft"],
	right: ["KeyD", "ArrowRight"],
	up: ["KeyW", "ArrowUp"],
	down: ["KeyS", "ArrowDown"],
	a: ["KeyJ", "KeyZ"],
	b: ["KeyK", "KeyX"],
	special: ["KeyE", "KeyL", "ShiftLeft", "ShiftRight"],
};

const BUTTONS = ["a", "b", "special"] as const;
export type Button = (typeof BUTTONS)[number];

/** Arrow keys keep working on focused sliders instead of being swallowed by the game. */
const isAdjustingSlider = (event: KeyboardEvent) =>
	event.target instanceof HTMLInputElement && event.code.startsWith("Arrow");

export class Controls {
	/** Held keys by `KeyboardEvent.code`. */
	readonly keys: Record<string, boolean> = {};
	private readonly stick = { x: 0, y: 0 };
	private readonly touched = { a: false, b: false, special: false };
	/** Presses since the last sample, so a tap shorter than one step still counts. */
	private readonly tapped = { a: false, b: false, special: false };

	attach(): void {
		window.addEventListener("keydown", this.onKeyDown);
		window.addEventListener("keyup", this.onKeyUp);
		window.addEventListener("blur", this.releaseAll);
	}

	detach(): void {
		window.removeEventListener("keydown", this.onKeyDown);
		window.removeEventListener("keyup", this.onKeyUp);
		window.removeEventListener("blur", this.releaseAll);
		this.releaseAll();
	}

	/** On-screen stick, each axis -1..1 in screen directions. */
	setStick(x: number, y: number): void {
		this.stick.x = x;
		this.stick.y = y;
	}

	setButton(button: Button, pressed: boolean): void {
		this.touched[button] = pressed;
		if (pressed) this.tapped[button] = true;
	}

	/** Read the current input. Call once per simulation step. */
	sample(): Input {
		const screenX = this.axis(KEYS.right, KEYS.left) + this.stick.x;
		const screenY = this.axis(KEYS.down, KEYS.up) + this.stick.y;
		// Screen directions to isometric world directions, capped at full tilt.
		const worldX = screenX + screenY;
		const worldY = screenY - screenX;
		const cap = Math.max(1, Math.hypot(worldX, worldY));
		return {
			moveX: worldX / cap,
			moveY: worldY / cap,
			a: this.readButton("a"),
			b: this.readButton("b"),
			special: this.readButton("special"),
		};
	}

	private readButton(button: Button): boolean {
		const pressed = this.isDown(KEYS[button]) || this.touched[button] || this.tapped[button];
		this.tapped[button] = false;
		return pressed;
	}

	private isDown(codes: string[]): boolean {
		return codes.some((code) => this.keys[code]);
	}

	private axis(positive: string[], negative: string[]): number {
		return (this.isDown(positive) ? 1 : 0) - (this.isDown(negative) ? 1 : 0);
	}

	private readonly onKeyDown = (event: KeyboardEvent) => {
		if (isAdjustingSlider(event)) return;
		if (event.code.startsWith("Arrow")) event.preventDefault();
		if (!event.repeat) {
			for (const button of BUTTONS) {
				if (KEYS[button].includes(event.code)) this.tapped[button] = true;
			}
		}
		this.keys[event.code] = true;
	};

	private readonly onKeyUp = (event: KeyboardEvent) => {
		this.keys[event.code] = false;
	};

	readonly releaseAll = () => {
		for (const code of Object.keys(this.keys)) this.keys[code] = false;
		this.setStick(0, 0);
		for (const button of BUTTONS) {
			this.touched[button] = false;
			this.tapped[button] = false;
		}
	};
}
