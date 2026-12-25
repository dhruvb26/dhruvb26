import type { ItemId } from "../../model/items";
import { setBoard } from "../../state/board";
import { addLink } from "../../state/item-actions";
import { cardAt } from "../hit-test";
import type { Gesture } from "./gesture";

export function startLink(from: ItemId): Gesture {
	return {
		move({ screen, world }) {
			const over = cardAt(screen);
			setBoard({ interaction: { kind: "link", from, over, pointer: world } });
		},
		end({ screen }) {
			const to = cardAt(screen);
			if (to) addLink(from, to);
			setBoard({ tool: "select" });
		},
		cancel: () => undefined,
	};
}
