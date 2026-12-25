import type { ItemId } from "../model/items";
import type { BoardStore } from "./board-store";

const STORAGE_KEY = "wb-items";

function isEntry(value: unknown): value is [ItemId, unknown] {
	return Array.isArray(value) && typeof value[0] === "string";
}

function readDocuments(): Map<ItemId, unknown> {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
		return new Map(Array.isArray(saved) ? saved.filter(isEntry) : []);
	} catch {
		// Blocked storage or a damaged save: start empty rather than not at all.
		return new Map();
	}
}

/** Fallback for when there is no database: this browser only, shared with no one. */
export function createLocalStore(): BoardStore {
	const documents = readDocuments();
	/** Rejects when storage is full or blocked. */
	const save = () =>
		new Promise<void>((resolve) => {
			localStorage.setItem(STORAGE_KEY, JSON.stringify([...documents]));
			resolve();
		});
	return {
		kind: "local",
		subscribe({ onChanges }) {
			onChanges(
				[...documents].map(([id, document]) => ({ id, document })),
				true,
			);
		},
		set(id, item) {
			documents.set(id, item);
			return save();
		},
		update(id, fields) {
			documents.set(id, { ...Object(documents.get(id)), ...fields });
			return save();
		},
		remove(id) {
			documents.delete(id);
			return save();
		},
	};
}
