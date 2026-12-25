import type { CSSProperties, ReactNode } from "react";
import { useBoard } from "../state/board";

interface Props {
	children: ReactNode;
}

/*
 * Both of these only re-render themselves when the view changes. Their children are created by the
 * stage, so React sees the same elements again and leaves the cards and arrows alone.
 */

/** Holds the cards, positioned in world units. */
export function World({ children }: Props) {
	const { x, y, z } = useBoard((s) => s.view);
	const style: CSSProperties & Record<"--px", string> = {
		transform: `translate(${x}px, ${y}px) scale(${z})`,
		// One on-screen pixel, for outlines and handles that shouldn't grow with the zoom.
		"--px": `${1 / z}px`,
	};
	return (
		<div className="world" style={style}>
			{children}
		</div>
	);
}

/**
 * Holds drawings in world units. The zoom is applied inside the SVG, not with CSS on its element,
 * so the browser redraws the curves at every zoom instead of stretching a finished picture.
 */
export function VectorLayer({ children }: Props) {
	const { x, y, z } = useBoard((s) => s.view);
	return (
		<svg className="vectors" aria-hidden="true">
			<g transform={`translate(${x} ${y}) scale(${z})`}>{children}</g>
		</svg>
	);
}
