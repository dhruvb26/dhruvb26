"use client";

import { type CSSProperties, type KeyboardEvent, useLayoutEffect, useRef } from "react";
import { setText, useNotes } from "./notes-store";

interface EditableTextProps {
	/** Stable key for the saved wording. */
	id: string;
	text: string;
	label: string;
	className?: string;
	style?: CSSProperties;
	startFocused?: boolean;
}

/** Click to edit. Enter or clicking away saves, Shift + Enter adds a line, Escape undoes. */
export function EditableText({
	id,
	text,
	label,
	className = "",
	style,
	startFocused = false,
}: EditableTextProps) {
	const ref = useRef<HTMLDivElement>(null);
	const value = useNotes().text[id] ?? text;

	// The browser owns the text while it is being typed, so only sync it from outside.
	useLayoutEffect(() => {
		const node = ref.current;
		if (node && node !== document.activeElement) node.textContent = value;
	}, [value]);

	useLayoutEffect(() => {
		if (startFocused) ref.current?.focus({ preventScroll: true });
	}, [startFocused]);

	const save = () => {
		const node = ref.current;
		if (!node) return;
		const next = (node.textContent ?? "").trim();
		node.textContent = next;
		if (next !== value) setText(id, next, text);
	};

	const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		if (e.nativeEvent.isComposing) return;
		if (e.key === "Escape") e.currentTarget.textContent = value;
		if (e.key === "Escape" || (e.key === "Enter" && !e.shiftKey)) {
			e.preventDefault();
			e.currentTarget.blur();
		}
	};

	return (
		// biome-ignore lint/a11y/useSemanticElements: an input cannot size itself to handwriting
		<div
			ref={ref}
			role="textbox"
			tabIndex={0}
			aria-label={label}
			aria-multiline="true"
			contentEditable="plaintext-only"
			suppressContentEditableWarning
			spellCheck={false}
			onBlur={save}
			onKeyDown={onKeyDown}
			className={`cursor-text whitespace-pre ${className}`}
			style={style}
		/>
	);
}
