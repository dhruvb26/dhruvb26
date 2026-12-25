/**
 * The hosted viewer's capabilities, as far as the board uses them. `use` resolves to null when the
 * viewer doesn't offer a capability, and `window.claude` is missing outside the viewer.
 */
interface ClaudeDocumentSnapshot {
	id: string;
	data(): unknown;
}

interface ClaudeDocumentChange {
	type: "added" | "modified" | "removed";
	doc: ClaudeDocumentSnapshot;
}

interface ClaudeQuerySnapshot {
	docChanges(): ClaudeDocumentChange[];
	metadata: { fromCache: boolean };
}

interface ClaudeDocumentReference {
	set(data: object): Promise<unknown>;
	update(fields: object): Promise<unknown>;
	delete(): Promise<unknown>;
}

interface ClaudeCollection {
	doc(id: string): ClaudeDocumentReference;
	onSnapshot(
		onNext: (snapshot: ClaudeQuerySnapshot) => void,
		onError: (error: unknown) => void,
	): () => void;
}

interface ClaudeDatabase {
	collection(name: string): ClaudeCollection;
}

interface ClaudeAssets {
	/** Uploads a file, which is then served at `/_blob/<id>`. */
	upload(file: Blob): Promise<{ id: string }>;
}

interface Window {
	claude?: {
		use(capability: "db"): Promise<ClaudeDatabase | null>;
		use(capability: "assets"): Promise<ClaudeAssets | null>;
	};
}
