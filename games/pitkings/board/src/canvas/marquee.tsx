import { useBoard } from "../state/board";

export function Marquee() {
	const box = useBoard((s) => (s.interaction?.kind === "marquee" ? s.interaction.box : null));
	if (!box) return null;
	return (
		<div className="marquee" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />
	);
}
