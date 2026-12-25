import type { ItemId } from "../model/items";

export interface FieldGuard {
	/** Keeps the local value of these fields until the returned function is called. */
	protect(id: ItemId, fields: string[]): () => void;
	/** `remote` with the protected fields taken from `local`. */
	merge(id: ItemId, remote: object, local: object | undefined): object;
}

/**
 * Lets remote changes in without undoing what is happening here. While a card is dragged, a note
 * is typed in, or a write is still on its way, only the fields involved are protected; everything
 * else about the item keeps updating live.
 */
export function createFieldGuard(): FieldGuard {
	const claims = new Map<ItemId, Set<string[]>>();
	return {
		protect(id, fields) {
			const itemClaims = claims.get(id) ?? new Set();
			claims.set(id, itemClaims);
			// A private copy, so that two equal claims are released one at a time.
			const claim = [...fields];
			itemClaims.add(claim);
			return () => {
				itemClaims.delete(claim);
				if (itemClaims.size === 0 && claims.get(id) === itemClaims) claims.delete(id);
			};
		},
		merge(id, remote, local) {
			const itemClaims = claims.get(id);
			if (!(itemClaims && local)) return remote;
			const fields = new Set([...itemClaims].flat());
			const kept = Object.entries(local).filter(([field]) => fields.has(field));
			return { ...remote, ...Object.fromEntries(kept) };
		},
	};
}
