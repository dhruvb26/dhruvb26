import { type Box, intersects, type Point } from "../model/geometry";
import { createInk } from "../model/ink";
import {
	createItemId,
	type ImageItem,
	type ImageMark,
	type Item,
	type ItemId,
	type NoteItem,
} from "../model/items";
import { toWorld } from "../model/view";
import type { PreparedImage } from "../sync/prepare-image";
import { commit, discardPreview, getBoard, previewItems, protectFields, setBoard } from "./board";
import type { ItemChange } from "./history";
import { itemBoxes } from "./selectors";

const NEW_NOTE_WIDTH = 220;
const NEW_IMAGE_WIDTH = 260;

export function select(ids: Iterable<ItemId>): void {
	setBoard({ selection: new Set(ids) });
}

/** Selects everything the box touches, on top of `alreadySelected`. */
export function selectWithin(box: Box, alreadySelected: ReadonlySet<ItemId>): void {
	const { items, sizes } = getBoard();
	const touched = [...itemBoxes(items, sizes)].filter(([, itemBox]) => intersects(itemBox, box));
	select([...alreadySelected, ...touched.map(([id]) => id)]);
}

function add(item: Item): ItemId {
	const id = createItemId();
	// `z` is when the item was made. Nothing here reads it, but the board has always saved it.
	const after = { ...item, z: Date.now() };
	commit([{ id, before: null, after }]);
	return id;
}

function change(id: ItemId, makeChange: (item: Item) => Item): void {
	const before = getBoard().items.get(id);
	if (before) commit([{ id, before, after: makeChange(before) }]);
}

export function deleteSelection(): void {
	const { items, selection } = getBoard();
	const isDoomed = ([id, item]: [ItemId, Item]) =>
		selection.has(id) || (item.t === "link" && (selection.has(item.a) || selection.has(item.b)));
	const doomed = [...items].filter(isDoomed);
	commit(doomed.map(([id, before]): ItemChange => ({ id, before, after: null })));
}

export function toggleMark(id: ItemId, mark: ImageMark): void {
	change(id, (item) =>
		item.t === "img" ? { ...item, mark: item.mark === mark ? null : mark } : item,
	);
}

export function toggleAnswered(id: ItemId): void {
	change(id, (item) =>
		item.t === "note" || item.t === "ink" ? { ...item, open: !item.open } : item,
	);
}

export function addLink(a: ItemId, b: ItemId): void {
	const links = [...getBoard().items.values()];
	const exists = links.some((item) => item.t === "link" && item.a === a && item.b === b);
	if (a === b || exists) return;
	const link = { t: "link", a, b, by: "you" } as const;
	add(link);
}

export function addInk(points: Point[]): void {
	if (points.length > 1) add(createInk(points));
}

export function addImage({ size, source }: PreparedImage, caption: string): void {
	const { view, screen } = getBoard();
	const center = toWorld(view, { x: screen.w / 2, y: screen.h / 2 });
	const h = Math.max(1, Math.round((NEW_IMAGE_WIDTH * size.h) / size.w));
	const image: ImageItem = {
		t: "img",
		by: "you",
		x: Math.round(center.x - NEW_IMAGE_WIDTH / 2),
		y: Math.round(center.y - h / 2),
		w: NEW_IMAGE_WIDTH,
		h,
		caption,
		mark: null,
		pixel: false,
		...source,
	};
	select([add(image)]);
}

// ---------- writing notes ----------

let releaseText: (() => void) | null = null;

function beginEditing(id: ItemId, isDraft: boolean): void {
	releaseText?.();
	releaseText = protectFields(id, ["text"]);
	setBoard({ editing: { id, isDraft }, selection: new Set([id]) });
}

export function editNote(id: ItemId): void {
	if (getBoard().items.get(id)?.t === "note") beginEditing(id, false);
}

/** Puts an empty note under the pointer, ready to type in. It is only saved once it has text. */
export function draftNote(at: Point): void {
	const id = createItemId();
	const note: NoteItem = {
		t: "note",
		by: "you",
		x: Math.round(at.x - 20),
		y: Math.round(at.y - 20),
		w: NEW_NOTE_WIDTH,
		text: "",
		open: true,
	};
	previewItems([[id, note]]);
	beginEditing(id, true);
}

/** Saves the text of the note being edited; a note left empty is removed. */
export function finishEditing(id: ItemId, text: string): void {
	const { editing, items } = getBoard();
	if (editing?.id !== id) return;
	setBoard({ editing: null });
	releaseText?.();
	const note = items.get(id);
	if (note?.t !== "note") return;
	const isEmpty = !text.trim();
	if (editing.isDraft && isEmpty) {
		discardPreview(id);
	} else if (editing.isDraft) {
		const saved = { ...note, text, z: Date.now() };
		commit([{ id, before: null, after: saved }]);
	} else if (isEmpty) {
		select([id]);
		deleteSelection();
	} else if (text !== note.text) {
		commit([{ id, before: note, after: { ...note, text } }]);
	}
}
