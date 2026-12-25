import { routeArrow } from "../model/arrow-route";
import { arrowShape, screenUnit } from "../model/arrow-shape";
import { useBoard } from "../state/board";
import { cardBoxes } from "../state/selectors";
import { Arrow } from "./arrow";

/** The arrow being drawn: it snaps to the card under the pointer, or else follows the pointer. */
export function LinkPreview() {
	const interaction = useBoard((s) => s.interaction);
	const boxes = useBoard((s) => cardBoxes(s.items, s.sizes));
	const unit = useBoard((s) => screenUnit(s.view.z));
	if (interaction?.kind !== "link" || interaction.over === interaction.from) return null;

	const from = boxes.get(interaction.from);
	const target = interaction.over ? boxes.get(interaction.over) : undefined;
	if (!from) return null;
	const route = routeArrow(from, target ?? { ...interaction.pointer, w: 1, h: 1 }, []);
	return <Arrow {...arrowShape(route, unit)} unit={unit} isDashed />;
}
