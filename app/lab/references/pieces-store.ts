import { useSyncExternalStore } from "react";
import { pushUndo } from "./history";
import { isPoint, type Point } from "./layout-store";

/** How far each board piece has been dragged from its place in source. Later keys sit on top. */
export type Moves = Readonly<Record<string, Point>>;

const KEY = "dhruvb26:lab-references:pieces";
const VERSION = 1;
const MAX_CHARS = 50_000;
const MAX_OFFSET = 5000;
const EMPTY: Moves = {};

let moves: Moves | null = null;
const listeners = new Set<() => void>();

function read(): Moves {
	try {
		const raw = window.localStorage.getItem(KEY);
		if (!raw || raw.length > MAX_CHARS) return EMPTY;
		const data = JSON.parse(raw);
		if (data?.version !== VERSION) return EMPTY;
		const valid = Object.entries(data.moves ?? {}).filter(
			(entry): entry is [string, Point] =>
				isPoint(entry[1]) && Math.max(Math.abs(entry[1].x), Math.abs(entry[1].y)) <= MAX_OFFSET,
		);
		return Object.fromEntries(valid);
	} catch {
		return EMPTY;
	}
}

export function getMoves() {
	moves ??= read();
	return moves;
}

export function subscribeMoves(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export const useMoves = () => useSyncExternalStore(subscribeMoves, getMoves, () => EMPTY);

function show(next: Moves) {
	moves = next;
	for (const listener of listeners) listener();
}

function save() {
	try {
		window.localStorage.setItem(KEY, JSON.stringify({ version: VERSION, moves: getMoves() }));
	} catch {
		// Storage can be full or blocked. Pieces then stay put until the page closes.
	}
}

/** Shows a piece at a new offset, on top of the others. Nothing is saved until `commitMove`. */
export function movePiece(id: string, { x, y }: Point) {
	const { [id]: _, ...rest } = getMoves();
	show({ ...rest, [id]: { x: Math.round(x), y: Math.round(y) } });
}

/** Saves the current positions. `before` is what undo goes back to. */
export function commitMove(before: Moves) {
	pushUndo(() => {
		show(before);
		save();
	});
	save();
}

export const cancelMove = show;
