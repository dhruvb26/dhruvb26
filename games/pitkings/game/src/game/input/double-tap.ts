/**
 * Charging without holding a button. Every press of A is a tap move; a second press soon after
 * starts a charge that runs by itself, and fires when full or when A is pressed again.
 */
import type { Fighter } from "../types";

const DOUBLE_TAP = 0.35;

export class DoubleTapCharge {
	private wasDown = false;
	private sinceTap = Number.POSITIVE_INFINITY;
	private charging = false;

	/** Turn the real button into the held-down button the simulation expects. */
	read(isDown: boolean, fighter: Fighter, dt: number): boolean {
		const pressed = isDown && !this.wasDown;
		this.wasDown = isDown;
		this.sinceTap += dt;
		if (this.charging) {
			const { charge, char, cdA } = fighter;
			const interrupted = fighter.falling || fighter.stun > 0 || fighter.dead > 0;
			const isFull = fighter.charging && charge >= char.holdAt + char.chargeTime;
			if (pressed || interrupted || isFull) {
				this.charging = false;
				return false;
			}
			// The first tap's cooldown has to run out before the charge can begin.
			return fighter.charging || cdA <= 0;
		}
		if (!pressed) return false;
		this.charging = this.sinceTap < DOUBLE_TAP;
		this.sinceTap = this.charging ? Number.POSITIVE_INFINITY : 0;
		return !this.charging;
	}
}
