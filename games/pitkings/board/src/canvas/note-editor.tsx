import { type KeyboardEvent, useLayoutEffect, useRef } from "react";
import type { ItemId } from "../model/items";
import { finishEditing } from "../state/item-actions";

interface Props {
	id: ItemId;
	initialText: string;
}

function placeCaretAtEnd(element: HTMLElement): void {
	const range = document.createRange();
	range.selectNodeContents(element);
	range.collapse(false);
	const selection = window.getSelection();
	selection?.removeAllRanges();
	selection?.addRange(range);
}

/**
 * Edits a note in place. A contenteditable grows with its text and wraps exactly like the finished
 * note, so nothing shifts when editing starts or ends. The browser owns the text until focus leaves;
 * React renders no children here that could overwrite it.
 */
export function NoteEditor({ id, initialText }: Props) {
	const ref = useRef<HTMLDivElement>(null);

	// biome-ignore lint/correctness/useExhaustiveDependencies: later changes must not reset the text
	useLayoutEffect(() => {
		const editor = ref.current;
		if (!editor) return;
		editor.textContent = initialText;
		editor.focus({ preventScroll: true });
		placeCaretAtEnd(editor);
	}, []);

	const save = () => finishEditing(id, ref.current?.innerText.replace(/\n+$/, "") ?? "");
	const onKeyDown = (event: KeyboardEvent) => {
		const isSubmit = event.key === "Enter" && (event.metaKey || event.ctrlKey);
		if (event.key !== "Escape" && !isSubmit) return;
		event.preventDefault();
		// Without this the board's own Escape would run next and clear the selection.
		event.nativeEvent.stopImmediatePropagation();
		ref.current?.blur();
	};

	return (
		// biome-ignore lint/a11y/useSemanticElements: a textarea can't size itself to its text
		<div
			ref={ref}
			className="note-text"
			role="textbox"
			tabIndex={0}
			aria-multiline="true"
			aria-label="Note text"
			contentEditable="plaintext-only"
			suppressContentEditableWarning
			onBlur={save}
			onKeyDown={onKeyDown}
		/>
	);
}
