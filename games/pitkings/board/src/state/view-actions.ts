import type { Point } from "../model/geometry";
import { centerOn, fitTo, mixViews, startAt, type View, zoomAt } from "../model/view";
import { getBoard, setBoard } from "./board";
import { contentBounds, nowBounds } from "./selectors";

const ANIMATION_MS = 280;

let animationFrame = 0;

function stopAnimation(): void {
	cancelAnimationFrame(animationFrame);
}

/** Moves the view at once, cutting short any animation. */
export function setView(view: View): void {
	stopAnimation();
	setBoard({ view });
}

function animateTo(target: View): void {
	stopAnimation();
	const { view: from, screen } = getBoard();
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
		setBoard({ view: target });
		return;
	}
	const startedAt = performance.now();
	const step = (now: number) => {
		const t = Math.min(1, Math.max(0, now - startedAt) / ANIMATION_MS);
		const eased = 1 - (1 - t) ** 3;
		setBoard({ view: t < 1 ? mixViews(from, target, screen, eased) : target });
		if (t < 1) animationFrame = requestAnimationFrame(step);
	};
	animationFrame = requestAnimationFrame(step);
}

export function panBy(dx: number, dy: number): void {
	const { view } = getBoard();
	setView({ ...view, x: view.x + dx, y: view.y + dy });
}

export function zoomBy(factor: number, anchor: Point): void {
	setView(zoomAt(getBoard().view, anchor, factor));
}

/** One press of a zoom button, around the middle of the screen. */
export function stepZoom(factor: number): void {
	const { view, screen } = getBoard();
	animateTo(zoomAt(view, { x: screen.w / 2, y: screen.h / 2 }, factor));
}

export function lookAt(world: Point): void {
	const { view, screen } = getBoard();
	setView(centerOn(view, screen, world));
}

export function fitBoard({ isAnimated = true } = {}): void {
	const { items, sizes, screen } = getBoard();
	const bounds = contentBounds(items, sizes);
	const target = bounds ? fitTo(bounds, screen) : { x: screen.w / 2, y: screen.h / 2, z: 1 };
	if (isAnimated) animateTo(target);
	else setView(target);
}

/** Where a first visit starts: the work in progress, or the whole board if there is none. */
export function openBoard(): void {
	const { items, sizes, screen } = getBoard();
	const now = nowBounds(items, sizes);
	if (now) setView(startAt(now, screen));
	else fitBoard({ isAnimated: false });
}
