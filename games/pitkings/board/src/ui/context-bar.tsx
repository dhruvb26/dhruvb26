import { useLayoutEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { pointOnRoute } from "../model/arrow-route";
import { type Box, clamp, type Size, unionOf } from "../model/geometry";
import type { Item, ItemId } from "../model/items";
import type { View } from "../model/view";
import { getBoard, useBoard } from "../state/board";
import { deleteSelection, editNote, toggleAnswered, toggleMark } from "../state/item-actions";
import { itemBoxes, linkRoutes } from "../state/selectors";

const SCREEN_MARGIN = 8;
const HEADER_BOTTOM = 60;
const DISTANCE = 14;

/** The box the bar sits above, in world units. An arrow counts as its middle point. */
function selectionBounds(): Box | null {
	const { items, sizes, selection } = getBoard();
	const boxes = itemBoxes(items, sizes);
	const routes = linkRoutes(items, sizes);
	const selected = [...selection].flatMap((id): Box[] => {
		const box = boxes.get(id);
		if (box) return [box];
		const route = routes.get(id);
		return route ? [{ ...pointOnRoute(route, 0.5), w: 0, h: 0 }] : [];
	});
	return unionOf(selected);
}

/** Above the selection, or below it when there is no room, and always on screen. */
function placeBar(anchor: Box, view: View, screen: Size, bar: Size) {
	const left = view.x + (anchor.x + anchor.w / 2) * view.z - bar.w / 2;
	const above = view.y + anchor.y * view.z - bar.h - DISTANCE;
	const below = view.y + (anchor.y + anchor.h) * view.z + DISTANCE;
	const top = above >= HEADER_BOTTOM || below > screen.h - bar.h - HEADER_BOTTOM ? above : below;
	return {
		left: clamp(left, SCREEN_MARGIN, Math.max(SCREEN_MARGIN, screen.w - bar.w - SCREEN_MARGIN)),
		top: clamp(top, HEADER_BOTTOM, screen.h - bar.h - HEADER_BOTTOM),
	};
}

function ItemActions({ id, item }: { id: ItemId; item: Item }) {
	const canAnswer = (item.t === "note" || item.t === "ink") && item.by === "you";
	return (
		<>
			{item.t === "img" && (
				<>
					<button type="button" onClick={() => toggleMark(id, "pick")}>
						{item.mark === "pick" ? "Unpick" : "✓ Pick"}
					</button>
					<button type="button" onClick={() => toggleMark(id, "x")}>
						{item.mark === "x" ? "Uncross" : "✕ Cross out"}
					</button>
				</>
			)}
			{canAnswer && (
				<button type="button" onClick={() => toggleAnswered(id)}>
					{item.open ? "Mark answered" : "Reopen"}
				</button>
			)}
			{item.t === "note" && (
				<button type="button" onClick={() => editNote(id)}>
					Edit
				</button>
			)}
		</>
	);
}

/** Actions for the selection. Hidden while something is being dragged, drawn or typed. */
export function ContextBar() {
	const isVisible = useBoard((s) => s.selection.size > 0 && !s.editing && !s.interaction);
	return isVisible ? <VisibleContextBar /> : null;
}

function VisibleContextBar() {
	const ref = useRef<HTMLDivElement>(null);
	const [size, setSize] = useState<Size>({ w: 0, h: 0 });
	const { view, screen, items, selection } = useBoard(
		useShallow(({ view, screen, items, selection, sizes }) => ({
			view,
			screen,
			items,
			selection,
			// Not read below, but the bar has to follow when a card changes size.
			sizes,
		})),
	);
	const [id] = selection;
	const onlyItem = selection.size === 1 ? items.get(id) : undefined;

	// The labels decide the width, so measure after every render; equal sizes don't render again.
	useLayoutEffect(() => {
		const { offsetWidth: w = 0, offsetHeight: h = 0 } = ref.current ?? {};
		setSize((last) => (last.w === w && last.h === h ? last : { w, h }));
	});

	const anchor = selectionBounds();
	if (!anchor) return null;
	return (
		<div ref={ref} className="panel context-bar" style={placeBar(anchor, view, screen, size)}>
			{onlyItem && <ItemActions id={id} item={onlyItem} />}
			<button type="button" className="danger" onClick={deleteSelection}>
				{selection.size > 1 ? `Delete ${selection.size}` : "Delete"}
			</button>
		</div>
	);
}
