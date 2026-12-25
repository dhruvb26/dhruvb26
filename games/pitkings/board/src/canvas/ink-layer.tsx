import { memo } from "react";
import { useShallow } from "zustand/react/shallow";
import { centerLine, inkPath, toPairs } from "../model/ink";
import type { ItemId } from "../model/items";
import { useBoard } from "../state/board";

const HIT_WIDTH = 18;

const Ink = memo(function Ink({ id }: { id: ItemId }) {
	const item = useBoard((s) => s.items.get(id));
	const isSelected = useBoard((s) => s.selection.has(id));
	if (item?.t !== "ink") return null;
	const points = toPairs(item.pts);
	const line = centerLine(points);
	const states = [`by-${item.by}`, isSelected && "is-selected", !item.open && "is-answered"];
	return (
		<g
			className={["ink", ...states].filter(Boolean).join(" ")}
			data-item-id={id}
			transform={`translate(${item.x} ${item.y})`}
		>
			{isSelected && <path className="halo" d={line} />}
			<path className="stroke" d={inkPath(points)} />
			<path className="hit" d={line} strokeWidth={HIT_WIDTH} />
		</g>
	);
});

function InkPreview() {
	const points = useBoard((s) => (s.interaction?.kind === "pen" ? s.interaction.points : null));
	if (!points) return null;
	const d = inkPath(
		points.map(({ x, y }) => [x, y]),
		false,
	);
	return (
		<g className="ink by-you">
			<path className="stroke" d={d} />
		</g>
	);
}

export function InkLayer() {
	const ids = useBoard(
		useShallow((s) => [...s.items].filter(([, item]) => item.t === "ink").map(([id]) => id)),
	);
	return (
		<>
			{ids.map((id) => (
				<Ink key={id} id={id} />
			))}
			<InkPreview />
		</>
	);
}
