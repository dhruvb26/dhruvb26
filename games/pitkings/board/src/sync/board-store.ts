import type { DocumentFields, Item, ItemId } from "../model/items";

/** A document that appeared or changed (`document`), or went away (null). */
export interface DocumentChange {
	id: ItemId;
	/** Unchecked: run it through `parseItem` before use. */
	document: unknown;
}

export interface BoardListener {
	/** `isSettled` is false while only cached documents have arrived. */
	onChanges(changes: DocumentChange[], isSettled: boolean): void;
	onError(error: unknown): void;
}

/** Where the board's documents live. Writes reject when they could not be saved. */
export interface BoardStore {
	readonly kind: "hosted" | "local";
	subscribe(listener: BoardListener): void;
	set(id: ItemId, item: Item): Promise<void>;
	update(id: ItemId, fields: DocumentFields): Promise<void>;
	remove(id: ItemId): Promise<void>;
}
