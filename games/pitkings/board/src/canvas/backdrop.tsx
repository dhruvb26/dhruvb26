import { useBoard } from "../state/board";

const DOT_SPACING = 22;
const MIN_SPACING_ON_SCREEN = 11;

/** Doubles or halves the grid so the dots stay about equally dense at every zoom. */
function spacingOnScreen(zoom: number): number {
	const spacing = DOT_SPACING * zoom;
	const doublings = Math.ceil(Math.log2(MIN_SPACING_ON_SCREEN / spacing));
	return spacing * 2 ** doublings;
}

export function Backdrop() {
	const { x, y, z } = useBoard((s) => s.view);
	const spacing = spacingOnScreen(z);
	return (
		<div
			className="backdrop"
			style={{
				backgroundSize: `${spacing}px ${spacing}px`,
				backgroundPosition: `${x - spacing / 2}px ${y - spacing / 2}px`,
			}}
		/>
	);
}
