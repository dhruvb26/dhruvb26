import { useBoard } from "../state/board";

/** Says who writes in which colour. */
export function Help() {
	return (
		<aside className="panel help">
			<b>You</b> write pink notes, draw, pick or cross out. <b>The agent</b> answers in lavender ✦.
			A pink note stays an <b>open mark</b> until it is answered.
		</aside>
	);
}

export function EmptyState() {
	const isEmpty = useBoard((s) => s.isLoaded && s.items.size === 0 && !s.interaction);
	if (!isEmpty) return null;
	return (
		<div className="empty">
			<p className="empty-title">Nothing here yet</p>
			<p>Double-click anywhere to write a note, drop in an image, or pick a tool below.</p>
		</div>
	);
}
