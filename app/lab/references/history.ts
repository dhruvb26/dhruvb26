const MAX_UNDO = 50;
const undoStack: (() => void)[] = [];

/** Remembers how to take back the change that was just made. Lasts until the page closes. */
export function pushUndo(undo: () => void) {
	undoStack.push(undo);
	if (undoStack.length > MAX_UNDO) undoStack.shift();
}

export function undoLast() {
	const undo = undoStack.pop();
	undo?.();
	return Boolean(undo);
}
