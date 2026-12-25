import { useShallow } from "zustand/react/shallow";
import { isCard } from "../model/items";
import { useBoard } from "../state/board";
import { Card } from "./card";

/** Only knows which cards there are; each card follows its own item, so a drag re-renders one. */
export function CardLayer() {
	const ids = useBoard(
		useShallow((s) => [...s.items].filter(([, item]) => isCard(item)).map(([id]) => id)),
	);
	return ids.map((id) => <Card key={id} id={id} />);
}
