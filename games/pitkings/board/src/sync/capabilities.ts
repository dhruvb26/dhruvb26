import type { BoardStore } from "./board-store";
import { createHostedStore } from "./hosted-store";
import { createLocalStore } from "./local-store";

export interface Capabilities {
	store: BoardStore;
	/** Resolves to null when images can't be uploaded here. */
	assets: Promise<ClaudeAssets | null>;
}

/**
 * Asks the viewer for its database and asset storage. The host scans the page's source for these
 * exact calls to learn what the board needs, so keep them spelled out.
 */
export async function requestCapabilities(): Promise<Capabilities> {
	if (!window.claude) return { store: createLocalStore(), assets: Promise.resolve(null) };
	const db = await window.claude.use("db");
	if (!db) return { store: createLocalStore(), assets: Promise.resolve(null) };
	return { store: createHostedStore(db), assets: window.claude.use("assets") };
}
