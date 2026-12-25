/**
 * The board's documents. Each item is one document in the `items` collection, and the agent reads
 * and writes the same documents from its side, so these shapes are a shared contract.
 */

export type ItemId = string;
export type Author = "you" | "agent";
export type ImageMark = "pick" | "x";

export interface NoteItem {
	t: "note";
	by: Author;
	x: number;
	y: number;
	w: number;
	text: string;
	/** A human note stays an "open mark" until someone answers it. */
	open: boolean;
	/** The agent needs an answer from the person: drawn in amber instead of lavender. */
	ask?: boolean;
}

export interface TitleItem {
	t: "title";
	by: Author;
	x: number;
	y: number;
	text: string;
	sub: string;
	/** The heading of a whole area. */
	big?: boolean;
}

export interface ImageItem {
	t: "img";
	by: Author;
	x: number;
	y: number;
	w: number;
	h: number;
	/** Uploaded image, by asset id. Wins over `src`. */
	asset?: string;
	/** Inline preview, used when uploads are unavailable. */
	src?: string;
	caption: string;
	mark: ImageMark | null;
	/** Pixel art: scale with nearest-neighbour. */
	pixel: boolean;
}

export interface LinkItem {
	t: "link";
	a: ItemId;
	b: ItemId;
}

export interface InkItem {
	t: "ink";
	by: Author;
	x: number;
	y: number;
	/** Flat list of offsets from (x, y): dx, dy, dx, dy, … */
	pts: number[];
	open: boolean;
}

/** Items that are laid out as boxes and can be connected with arrows. */
export type CardItem = NoteItem | TitleItem | ImageItem;
export type Item = CardItem | LinkItem | InkItem;

export type DocumentValue = string | number | boolean | null | number[];
/** A partial document, as sent to the database's `update`. */
export type DocumentFields = Record<string, DocumentValue>;

export function isCard(item: Item | undefined): item is CardItem {
	return item?.t === "note" || item?.t === "title" || item?.t === "img";
}

/** Something the human left on the board that the agent has not answered yet. */
export function isOpenMark(item: Item): boolean {
	return (item.t === "note" || item.t === "ink") && item.by === "you" && item.open;
}

export function createItemId(): ItemId {
	return `h${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
