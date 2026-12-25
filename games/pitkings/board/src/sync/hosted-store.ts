import type { BoardStore } from "./board-store";

const COLLECTION = "items";

/** The shared board, saved in the hosted viewer's database. */
export function createHostedStore(db: ClaudeDatabase): BoardStore {
	const collection = db.collection(COLLECTION);
	return {
		kind: "hosted",
		subscribe({ onChanges, onError }) {
			collection.onSnapshot((snapshot) => {
				const changes = snapshot.docChanges().map(({ type, doc }) => ({
					id: doc.id,
					document: type === "removed" ? null : doc.data(),
				}));
				onChanges(changes, !snapshot.metadata.fromCache);
			}, onError);
		},
		async set(id, item) {
			await collection.doc(id).set(item);
		},
		async update(id, fields) {
			await collection.doc(id).update(fields);
		},
		async remove(id) {
			await collection.doc(id).delete();
		},
	};
}
