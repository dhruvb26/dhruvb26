/** How much of the screen the interface covers, so the camera can frame the fight in what is left. */
import type { Insets } from "../../game/render/view";

export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0 };

const boxesOf = (selector: string) =>
	[...document.querySelectorAll(selector)].map((element) => element.getBoundingClientRect());

/** Measured from the page, so the stylesheets stay the only place with sizes in them. */
export function measureInsets(): Insets {
	const { innerWidth, innerHeight } = window;
	const top = Math.max(
		0,
		...boxesOf(".match-hud .status-bar, .practice-bar").map(({ bottom }) => bottom),
	);
	const [tuning] = boxesOf(".tuning");
	const isBeside = tuning && tuning.left > innerWidth / 2;
	const lower = tuning && !isBeside ? [tuning] : [];
	// On a landscape phone the controls sit in the corners and leave the middle free.
	if (innerHeight > innerWidth) lower.push(...boxesOf(".stick, .touch-button"));
	const lowest = Math.min(innerHeight, ...lower.map((box) => box.top));
	return {
		top: Math.round(top),
		right: isBeside ? Math.round(innerWidth - tuning.left) : 0,
		bottom: Math.round(innerHeight - lowest),
	};
}
