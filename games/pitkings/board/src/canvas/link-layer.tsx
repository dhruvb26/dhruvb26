import { memo } from "react";
import { type ArrowShape, arrowShape, screenUnit } from "../model/arrow-shape";
import type { ItemId } from "../model/items";
import { useBoard } from "../state/board";
import { linkRoutes } from "../state/selectors";
import { Arrow } from "./arrow";

const HIT_WIDTH = 18;

interface LinkProps extends ArrowShape {
	id: ItemId;
	unit: number;
}

/** Takes finished paths, so moving one card only redraws the arrows whose paths changed. */
const Link = memo(function Link({ id, unit, ...shape }: LinkProps) {
	const isSelected = useBoard((s) => s.selection.has(id));
	return (
		<g className={isSelected ? "link is-selected" : "link"} data-item-id={id}>
			<path className="hit" d={shape.shaft} strokeWidth={HIT_WIDTH * unit} />
			<Arrow {...shape} unit={unit} />
		</g>
	);
});

export function LinkLayer() {
	const routes = useBoard((s) => linkRoutes(s.items, s.sizes));
	const unit = useBoard((s) => screenUnit(s.view.z));
	return [...routes].map(([id, route]) => (
		<Link key={id} id={id} unit={unit} {...arrowShape(route, unit)} />
	));
}
