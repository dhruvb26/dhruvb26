import type { TitleItem } from "../model/items";

export function TitleCard({ title }: { title: TitleItem }) {
	return (
		<div className="title">
			{title.text}
			{title.sub && <small>{title.sub}</small>}
		</div>
	);
}
