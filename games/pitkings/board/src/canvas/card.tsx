import { memo, useLayoutEffect, useRef } from "react";
import { type CardItem, type ItemId, isCard } from "../model/items";
import { useBoard } from "../state/board";
import { ImageCard } from "./image-card";
import { measureCard } from "./measure-card";
import { NoteCard } from "./note-card";
import { TitleCard } from "./title-card";

function CardContent({ id, item }: { id: ItemId; item: CardItem }) {
	switch (item.t) {
		case "note":
			return <NoteCard id={id} note={item} />;
		case "title":
			return <TitleCard title={item} />;
		case "img":
			return <ImageCard image={item} />;
	}
}

/** Places a card on the board and draws what all cards share: selection, resizing, measuring. */
export const Card = memo(function Card({ id }: { id: ItemId }) {
	const ref = useRef<HTMLDivElement>(null);
	const item = useBoard((s) => s.items.get(id));
	const isSelected = useBoard((s) => s.selection.has(id));
	const isOnlySelected = useBoard((s) => s.selection.size === 1 && s.selection.has(id));
	const isLinkTarget = useBoard(
		({ interaction }) =>
			interaction?.kind === "link" && interaction.over === id && interaction.from !== id,
	);

	useLayoutEffect(() => (ref.current ? measureCard(id, ref.current) : undefined), [id]);

	if (!isCard(item)) return null;
	const states = [isSelected && "is-selected", isLinkTarget && "is-target"];
	return (
		<div
			ref={ref}
			className={["card", ...states].filter(Boolean).join(" ")}
			data-item-id={id}
			style={{ left: item.x, top: item.y, width: item.t === "title" ? undefined : item.w }}
		>
			<CardContent id={id} item={item} />
			{isOnlySelected && item.t !== "title" && <div className="grip" data-grip />}
		</div>
	);
});
