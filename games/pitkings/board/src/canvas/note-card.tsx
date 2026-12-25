import type { ItemId, NoteItem } from "../model/items";
import { useBoard } from "../state/board";
import { NoteEditor } from "./note-editor";
import { NoteText } from "./note-text";

export function NoteCard({ id, note }: { id: ItemId; note: NoteItem }) {
	const isEditing = useBoard((s) => s.editing?.id === id);
	const isAnswered = note.by === "you" && !note.open;
	const states = [`by-${note.by}`, isAnswered && "is-answered", note.ask && "is-ask"];
	return (
		<div className={["note", ...states].filter(Boolean).join(" ")}>
			{isEditing ? <NoteEditor id={id} initialText={note.text} /> : <NoteText text={note.text} />}
		</div>
	);
}
