import type { Item, ItemId } from "../model/items";

/** One item going from `before` to `after`; null means it doesn't exist. */
export interface ItemChange {
	id: ItemId;
	before: Item | null;
	after: Item | null;
}

export interface History {
	undo: ItemChange[][];
	redo: ItemChange[][];
}

const MAX_STEPS = 200;

export const EMPTY_HISTORY: History = { undo: [], redo: [] };

export function record(history: History, step: ItemChange[]): History {
	return { undo: [...history.undo, step].slice(-MAX_STEPS), redo: [] };
}

export function invert(step: ItemChange[]): ItemChange[] {
	return step.map(({ id, before, after }) => ({ id, before: after, after: before })).reverse();
}
