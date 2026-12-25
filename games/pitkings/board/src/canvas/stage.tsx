import { useEffect, useRef } from "react";
import { useBoard } from "../state/board";
import type { Interaction, Tool } from "../state/interaction";
import { Backdrop } from "./backdrop";
import { CardLayer } from "./card-layer";
import { InkLayer } from "./ink-layer";
import { LinkLayer } from "./link-layer";
import { LinkPreview } from "./link-preview";
import { Marquee } from "./marquee";
import { attachPointerInput } from "./pointer-input";
import { VectorLayer, World } from "./world";

const TOOL_CURSORS: Record<Tool, string> = {
	select: "default",
	hand: "grab",
	pen: "crosshair",
	note: "copy",
	arrow: "crosshair",
};

function cursorFor(tool: Tool, interaction: Interaction | null, isSpaceHeld: boolean): string {
	if (interaction?.kind === "pan") return "grabbing";
	if (interaction?.kind === "move") return "move";
	if (interaction?.kind === "resize") return "nwse-resize";
	return isSpaceHeld ? "grab" : TOOL_CURSORS[tool];
}

/** The infinite canvas: everything that pans and zooms, from the dots up to the ink. */
export function Stage() {
	const ref = useRef<HTMLDivElement>(null);
	const tool = useBoard((s) => s.tool);
	const cursor = useBoard((s) => cursorFor(s.tool, s.interaction, s.isSpaceHeld));

	useEffect(() => (ref.current ? attachPointerInput(ref.current) : undefined), []);

	return (
		<div ref={ref} className="stage" data-tool={tool} style={{ cursor }}>
			<Backdrop />
			<VectorLayer>
				<LinkLayer />
			</VectorLayer>
			<World>
				<CardLayer />
			</World>
			<VectorLayer>
				<InkLayer />
				<LinkPreview />
			</VectorLayer>
			<Marquee />
		</div>
	);
}
