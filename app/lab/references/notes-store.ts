import { useSyncExternalStore } from "react";
import { pushUndo } from "./history";

/** One end of an arrow: a fraction of an item's size, or a canvas point when `item` is null. */
export interface Anchor {
	item: string | null;
	x: number;
	y: number;
	/** Board piece the end sits on. The end follows it, and x and y assume it has not moved. */
	piece?: string;
}

export interface DrawnArrow {
	id: string;
	from: Anchor;
	to: Anchor;
	/** Pen size, so an arrow keeps the look it had at the zoom it was drawn at. */
	size: number;
}

interface Notes {
	/** Edited wording, keyed by text ID. Anything missing uses the wording in source. */
	text: Record<string, string>;
	arrows: DrawnArrow[];
	/** Arrows and marks from source that were deleted on the canvas. */
	hidden: string[];
}

const KEY = "dhruvb26:lab-references:notes";
const VERSION = 1;
const MAX_CHARS = 200_000;
const MAX_TEXT = 300;
const MAX_ARROWS = 300;
const MAX_COORDINATE = 50_000;
const EMPTY: Notes = { text: {}, arrows: [], hidden: [] };

let notes: Notes | null = null;
const listeners = new Set<() => void>();

const isNumber = (value: unknown) => typeof value === "number" && Math.abs(value) <= MAX_COORDINATE;

function isAnchor(value: unknown): value is Anchor {
	if (typeof value !== "object" || value === null) return false;
	const { item, x, y, piece } = value as Record<string, unknown>;
	if (piece !== undefined && typeof piece !== "string") return false;
	return (item === null || typeof item === "string") && isNumber(x) && isNumber(y);
}

function isArrow(value: unknown): value is DrawnArrow {
	if (typeof value !== "object" || value === null) return false;
	const { id, from, to, size } = value as Record<string, unknown>;
	const sized = typeof size === "number" && size > 0 && size <= 5;
	return typeof id === "string" && isAnchor(from) && isAnchor(to) && sized;
}

function read(): Notes {
	try {
		const raw = window.localStorage.getItem(KEY);
		if (!raw || raw.length > MAX_CHARS) return EMPTY;
		const data = JSON.parse(raw);
		if (data?.version !== VERSION) return EMPTY;
		const text = Object.entries(data.text ?? {}).filter(
			(entry): entry is [string, string] =>
				typeof entry[1] === "string" && entry[1].length <= MAX_TEXT,
		);
		const arrows = Array.isArray(data.arrows) ? data.arrows.filter(isArrow) : [];
		const hidden = Array.isArray(data.hidden)
			? data.hidden.filter((id: unknown): id is string => typeof id === "string")
			: [];
		return {
			text: Object.fromEntries(text),
			arrows: arrows.slice(0, MAX_ARROWS),
			hidden: hidden.slice(0, MAX_ARROWS),
		};
	} catch {
		return EMPTY;
	}
}

function current() {
	notes ??= read();
	return notes;
}

function update(next: Notes) {
	notes = next;
	try {
		window.localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...next }));
	} catch {
		// Storage can be full or blocked. Edits then last until the page closes.
	}
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export const useNotes = () => useSyncExternalStore(subscribe, current, () => EMPTY);

/** Saves edited wording, or forgets the edit when it matches the source again. */
export function setText(id: string, value: string, original: string) {
	const { [id]: _, ...rest } = current().text;
	const text = value === original ? rest : { ...rest, [id]: value.slice(0, MAX_TEXT) };
	update({ ...current(), text });
}

export function addArrow(arrow: DrawnArrow) {
	const { arrows } = current();
	if (arrows.length >= MAX_ARROWS) return;
	update({ ...current(), arrows: [...arrows, arrow] });
	pushUndo(() => {
		update({ ...current(), arrows: current().arrows.filter(({ id }) => id !== arrow.id) });
	});
}

/** Removes a drawn arrow, or hides one that comes from source. Undo brings either back. */
export function removeArrow(id: string) {
	const { arrows, hidden } = current();
	if (selected === id) selectArrow(null);
	const drawn = arrows.find((arrow) => arrow.id === id);
	if (drawn) {
		update({ ...current(), arrows: arrows.filter((arrow) => arrow !== drawn) });
		pushUndo(() => update({ ...current(), arrows: [...current().arrows, drawn] }));
	} else if (!hidden.includes(id)) {
		update({ ...current(), hidden: [...hidden, id] });
		pushUndo(() => {
			update({ ...current(), hidden: current().hidden.filter((other) => other !== id) });
		});
	}
}

let selected: string | null = null;

export const getSelected = () => selected;

export function selectArrow(id: string | null) {
	if (selected === id) return;
	selected = id;
	for (const listener of listeners) listener();
}

export const useSelected = () => useSyncExternalStore(subscribe, getSelected, () => null);
