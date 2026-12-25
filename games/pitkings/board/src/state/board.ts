import { create } from "zustand";
import type { Size } from "../model/geometry";
import { type DocumentFields, type Item, type ItemId, isCard } from "../model/items";
import { changedFields, parseItem } from "../model/parse-item";
import type { View } from "../model/view";
import type { BoardStore, DocumentChange } from "../sync/board-store";
import { createFieldGuard } from "./field-guard";
import { EMPTY_HISTORY, type History, type ItemChange, invert, record } from "./history";
import type { Interaction, Tool } from "./interaction";
import { loadView } from "./saved-view";

export interface Status {
	text: string;
	isWarning: boolean;
}

export interface Editing {
	id: ItemId;
	/** A note that isn't saved until it has some text. */
	isDraft: boolean;
}

interface BoardState {
	items: ReadonlyMap<ItemId, Item>;
	/** Measured sizes of the cards on screen; notes and captions get their height from the DOM. */
	sizes: ReadonlyMap<ItemId, Size>;
	selection: ReadonlySet<ItemId>;
	editing: Editing | null;
	tool: Tool;
	interaction: Interaction | null;
	isSpaceHeld: boolean;
	view: View;
	screen: Size;
	history: History;
	/** True once the first documents have arrived. */
	isLoaded: boolean;
	connection: Status;
	/** Takes the place of `connection` in the header. */
	saveError: string | null;
	notice: string | null;
}

export const useBoard = create<BoardState>(() => ({
	items: new Map(),
	sizes: new Map(),
	selection: new Set(),
	editing: null,
	tool: "select",
	interaction: null,
	isSpaceHeld: false,
	view: loadView() ?? { x: 80, y: 80, z: 1 },
	screen: { w: window.innerWidth, h: window.innerHeight },
	history: EMPTY_HISTORY,
	isLoaded: false,
	connection: { text: "loading…", isWarning: false },
	saveError: null,
	notice: null,
}));

export const getBoard = useBoard.getState;
export const setBoard = useBoard.setState;

// ---------- saving ----------

const guard = createFieldGuard();
export const protectFields = guard.protect;

/** Edits made before the board has connected wait here for their store. */
let resolveStore: (store: BoardStore) => void;
const storeReady = new Promise<BoardStore>((resolve) => {
	resolveStore = resolve;
});
/** Deleted here, but the store may still report them until it has caught up. */
const deleting = new Set<ItemId>();

export function attachStore(store: BoardStore): void {
	resolveStore(store);
}

function describeSaveError(error: unknown): string {
	const isFull = error instanceof Object && "code" in error && error.code === "quota_exceeded";
	return isFull ? "board is full" : "couldn't save that change";
}

async function save(write: (store: BoardStore) => Promise<void>): Promise<void> {
	try {
		await write(await storeReady);
		if (getBoard().saveError) setBoard({ saveError: null });
	} catch (error) {
		setBoard({ saveError: describeSaveError(error) });
	}
}

async function saveSet(id: ItemId, item: Item): Promise<void> {
	const release = guard.protect(id, Object.keys(item));
	await save((store) => store.set(id, item));
	release();
}

async function saveUpdate(id: ItemId, fields: DocumentFields): Promise<void> {
	const release = guard.protect(id, Object.keys(fields));
	await save((store) => store.update(id, fields));
	release();
}

async function saveRemoval(id: ItemId): Promise<void> {
	deleting.add(id);
	await save((store) => store.remove(id));
	deleting.delete(id);
}

// ---------- editing ----------

/** Removes ids from the selection once their items are gone. */
function keepExisting(selection: ReadonlySet<ItemId>, items: ReadonlyMap<ItemId, Item>) {
	const kept = [...selection].filter((id) => items.has(id));
	return kept.length === selection.size ? selection : new Set(kept);
}

function replaceItems(items: ReadonlyMap<ItemId, Item>): void {
	setBoard({ items, selection: keepExisting(getBoard().selection, items) });
}

/** Changes items on this screen only, for previews such as dragging. Follow up with `commit`. */
export function previewItems(changed: Iterable<[ItemId, Item]>): void {
	const items = new Map(getBoard().items);
	for (const [id, item] of changed) items.set(id, item);
	setBoard({ items });
}

/** Takes an unsaved item off this screen. */
export function discardPreview(id: ItemId): void {
	const items = new Map(getBoard().items);
	items.delete(id);
	replaceItems(items);
}

/**
 * Applies changes here at once and saves them. Only the fields that differ are written on top of
 * the current item, so undoing a move doesn't also undo a text edit someone made since.
 */
function apply(step: ItemChange[]): void {
	const items = new Map(getBoard().items);
	for (const { id, before, after } of step) {
		if (!after) {
			items.delete(id);
			saveRemoval(id);
		} else if (!before) {
			items.set(id, after);
			saveSet(id, after);
		} else if (items.has(id)) {
			const fields = changedFields(before, after);
			items.set(id, parseItem({ ...items.get(id), ...fields }) ?? after);
			saveUpdate(id, fields);
		}
	}
	replaceItems(items);
}

/** Every lasting edit goes through here: it is shown, saved, and can be undone. */
export function commit(step: ItemChange[]): void {
	if (step.length === 0) return;
	apply(step);
	setBoard({ history: record(getBoard().history, step) });
}

export function undo(): void {
	const { undo: past, redo: future } = getBoard().history;
	const step = past.at(-1);
	if (!step) return;
	apply(invert(step));
	setBoard({ history: { undo: past.slice(0, -1), redo: [...future, step] } });
}

export function redo(): void {
	const { undo: past, redo: future } = getBoard().history;
	const step = future.at(-1);
	if (!step) return;
	apply(step);
	setBoard({ history: { undo: [...past, step], redo: future.slice(0, -1) } });
}

// ---------- changes from elsewhere ----------

export function receiveChanges(changes: DocumentChange[]): void {
	const items = new Map(getBoard().items);
	for (const { id, document } of changes) {
		if (deleting.has(id)) continue;
		const item = document instanceof Object ? guard.merge(id, document, items.get(id)) : null;
		const parsed = parseItem(item);
		if (parsed) items.set(id, parsed);
		else items.delete(id);
	}
	replaceItems(items);
	const { editing } = getBoard();
	if (editing && !items.has(editing.id)) setBoard({ editing: null });
}

// ---------- measuring ----------

export function setCardSizes(measured: Iterable<[ItemId, Size]>): void {
	const sizes = new Map(getBoard().sizes);
	for (const [id, size] of measured) sizes.set(id, size);
	setBoard({ sizes });
}

export function forgetCardSize(id: ItemId): void {
	const sizes = new Map(getBoard().sizes);
	sizes.delete(id);
	setBoard({ sizes });
}

/** True when every card has been laid out, so the board's extent is known. */
export function isMeasured({ items, sizes }: BoardState): boolean {
	for (const [id, item] of items) if (isCard(item) && !sizes.has(id)) return false;
	return true;
}
