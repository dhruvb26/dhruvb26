import type { Anchor, DrawnArrow } from "./notes-store";
import { type PenCurve, type PenPoint, penArrow, pointOnCurve } from "./pen";

export interface InkColors {
	ink: string;
	paper: string;
}

export interface CanvasLink {
	/** Stable key for the saved wording. */
	id: string;
	/** Ends attached to an item follow it when it moves. */
	from: Anchor;
	to: Anchor;
	/** Offsets of the two bend points from those ends. Left out, the arrow gets a gentle arc. */
	bend?: [PenPoint, PenPoint];
	size: number;
	text: string;
	/** Drawn by hand on the canvas, so it can be deleted there too. */
	drawn?: boolean;
	/** Fixed colours for arrows on an item that ignores the theme. */
	colors?: InkColors;
}

export const fromDrawn = (arrow: DrawnArrow, colors?: InkColors): CanvasLink => ({
	...arrow,
	text: "",
	drawn: true,
	colors,
});

/** An arc that bulges upwards, for arrows without their own bend. */
function arc(start: PenPoint, end: PenPoint): PenCurve {
	const dx = end[0] - start[0];
	const dy = end[1] - start[1];
	const side = dx >= 0 ? 0.18 : -0.18;
	const at = (t: number): PenPoint => [
		start[0] + dx * t + dy * side,
		start[1] + dy * t - dx * side,
	];
	return [start, at(0.33), at(0.67), end];
}

export function linkCurve(start: PenPoint, end: PenPoint, bend?: CanvasLink["bend"]): PenCurve {
	if (!bend) return arc(start, end);
	const [a, b] = bend;
	return [start, [start[0] + a[0], start[1] + a[1]], [end[0] + b[0], end[1] + b[1]], end];
}

const seedOf = (id: string) => [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 97;

export function drawLink(
	group: SVGGElement,
	label: HTMLElement | undefined,
	link: CanvasLink,
	curve: PenCurve,
) {
	const d = penArrow(curve, seedOf(link.id), link.size);
	for (const path of group.children) path.setAttribute("d", d);
	if (!label) return;
	// The label sits on the outside of the bend, clear of the line.
	const [x, y] = pointOnCurve(curve, 0.5);
	const outX = x - (curve[0][0] + curve[3][0]) / 2;
	const outY = y - (curve[0][1] + curve[3][1]) / 2;
	const length = Math.hypot(outX, outY) || 1;
	const [nx, ny] = [outX / length, outY / length];
	const gap = 24 * link.size;
	label.style.transform = `translate(${x + nx * gap}px, ${y + ny * gap}px) scale(var(--label-scale, 1)) translate(${(nx - 1) * 50}%, ${(ny - 1) * 50}%)`;
}
