import { getBoard, redo, setBoard, undo } from "../state/board";
import { importImage } from "../state/connect";
import { deleteSelection, select } from "../state/item-actions";
import { fitBoard } from "../state/view-actions";

const SHORTCUTS: Partial<Record<string, () => void>> = {
	v: () => setBoard({ tool: "select" }),
	h: () => setBoard({ tool: "hand" }),
	p: () => setBoard({ tool: "pen" }),
	n: () => setBoard({ tool: "note" }),
	a: () => setBoard({ tool: "arrow" }),
	"1": () => fitBoard(),
	escape: () => {
		select([]);
		setBoard({ tool: "select" });
	},
	delete: deleteSelection,
	backspace: deleteSelection,
};

function runCommand(event: KeyboardEvent): void {
	const key = event.key.toLowerCase();
	if (key !== "z" && key !== "y") return;
	event.preventDefault();
	// Undoing halfway through a drag would pull the item from under the pointer.
	if (getBoard().interaction) return;
	if (key === "y" || event.shiftKey) redo();
	else undo();
}

/** Space presses a button that someone has tabbed to, instead of panning. */
function isOnFocusedButton({ target }: KeyboardEvent): boolean {
	return target instanceof HTMLButtonElement && target.matches(":focus-visible");
}

/** Connects the board's keyboard shortcuts. Returns a function that disconnects them. */
export function attachKeyboardInput(openImagePicker: () => void): () => void {
	const runShortcut = (key: string) => {
		if (key === "i") openImagePicker();
		else if (!getBoard().interaction) SHORTCUTS[key]?.();
	};
	const onKeyDown = (event: KeyboardEvent) => {
		if (getBoard().editing || event.altKey) return;
		if (event.ctrlKey || event.metaKey) {
			runCommand(event);
		} else if (event.code !== "Space") {
			runShortcut(event.key.toLowerCase());
		} else if (!isOnFocusedButton(event)) {
			event.preventDefault();
			setBoard({ isSpaceHeld: true });
		}
	};
	const onKeyUp = (event: KeyboardEvent) => {
		if (event.code === "Space") setBoard({ isSpaceHeld: false });
	};
	const onPaste = (event: ClipboardEvent) => {
		if (getBoard().editing) return;
		const files = [...(event.clipboardData?.files ?? [])];
		importImage(files.find((file) => file.type.startsWith("image/")));
	};
	// A button clicked with the mouse gives the keyboard back, or Space would press it again.
	const onClick = ({ detail, target }: MouseEvent) => {
		const isMouseClick = detail > 0;
		if (isMouseClick && target instanceof Element) target.closest("button")?.blur();
	};
	// A key released while another window has focus never reaches us.
	const onBlur = () => setBoard({ isSpaceHeld: false });

	const listeners = new AbortController();
	const { signal } = listeners;
	window.addEventListener("keydown", onKeyDown, { signal });
	window.addEventListener("keyup", onKeyUp, { signal });
	window.addEventListener("click", onClick, { signal });
	window.addEventListener("paste", onPaste, { signal });
	window.addEventListener("blur", onBlur, { signal });
	return () => listeners.abort();
}
