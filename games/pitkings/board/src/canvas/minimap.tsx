import { type PointerEvent, useEffect, useMemo, useRef } from "react";
import { type Box, type Size, unionOf } from "../model/geometry";
import type { Item } from "../model/items";
import { toWorld } from "../model/view";
import { useBoard } from "../state/board";
import { cardBoxes } from "../state/selectors";
import { lookAt } from "../state/view-actions";

const MAP: Size = { w: 168, h: 104 };
const PADDING = 8;
/** Canvas pixels per CSS pixel, enough for sharp edges on phones and high-density screens. */
const DENSITY = 3;
const MIN_MARK_SIZE = 2;

function colorOf(item: Item | undefined): string {
	if (item?.t === "img") return item.mark === "pick" ? "#c2185b" : "#b9b5aa";
	return item && "by" in item && item.by === "agent" ? "#c3c3ee" : "#f3a9c2";
}

/** The part of the world the map covers, and how it is scaled and centred to fit. */
function mapOf(covered: Box) {
	const scale = Math.min((MAP.w - PADDING * 2) / covered.w, (MAP.h - PADDING * 2) / covered.h);
	return {
		scale,
		x: (MAP.w - covered.w * scale) / 2 - covered.x * scale,
		y: (MAP.h - covered.h * scale) / 2 - covered.y * scale,
	};
}

export function Minimap() {
	const ref = useRef<HTMLCanvasElement>(null);
	const items = useBoard((s) => s.items);
	const boxes = useBoard((s) => cardBoxes(s.items, s.sizes));
	const view = useBoard((s) => s.view);
	const screen = useBoard((s) => s.screen);

	const visible = useMemo(() => {
		const corner = toWorld(view, { x: 0, y: 0 });
		return { ...corner, w: screen.w / view.z, h: screen.h / view.z };
	}, [view, screen]);
	const map = useMemo(
		() => mapOf(unionOf([visible, ...boxes.values()]) ?? visible),
		[boxes, visible],
	);

	useEffect(() => {
		const canvas = ref.current?.getContext("2d");
		if (!canvas) return;
		canvas.setTransform(DENSITY, 0, 0, DENSITY, 0, 0);
		canvas.clearRect(0, 0, MAP.w, MAP.h);
		const toMap = (box: Box) => ({
			x: map.x + box.x * map.scale,
			y: map.y + box.y * map.scale,
			w: Math.max(MIN_MARK_SIZE, box.w * map.scale),
			h: Math.max(MIN_MARK_SIZE, box.h * map.scale),
		});
		for (const [id, box] of boxes) {
			const { x, y, w, h } = toMap(box);
			canvas.fillStyle = colorOf(items.get(id));
			canvas.fillRect(x, y, w, h);
		}
		const { x, y, w, h } = toMap(visible);
		canvas.strokeStyle = "#3a2fc2";
		canvas.lineWidth = 1.5;
		canvas.beginPath();
		canvas.roundRect(x, y, w, h, 3);
		canvas.stroke();
	}, [items, boxes, visible, map]);

	const goTo = (event: PointerEvent<HTMLCanvasElement>) => {
		if (event.buttons !== 1) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		const corner = event.currentTarget.getBoundingClientRect();
		lookAt({
			x: (event.clientX - corner.left - map.x) / map.scale,
			y: (event.clientY - corner.top - map.y) / map.scale,
		});
	};

	return (
		<div className="panel minimap">
			<canvas
				ref={ref}
				width={MAP.w * DENSITY}
				height={MAP.h * DENSITY}
				onPointerDown={goTo}
				onPointerMove={goTo}
			/>
		</div>
	);
}
