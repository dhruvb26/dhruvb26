"use client";

import {
	type CSSProperties,
	type KeyboardEvent,
	type PointerEvent,
	type ReactNode,
	useEffect,
	useRef,
} from "react";
import type { Point } from "./layout-store";
import { cancelMove, commitMove, getMoves, type Moves, movePiece } from "./pieces-store";

/** Smaller movements than this, in screen pixels, count as a click. */
const SLOP = 4;

interface Drag {
	pointer: number;
	start: Point;
	origin: Point;
	before: Moves;
	scale: number;
	limits: { left: number; right: number; top: number; bottom: number };
	moving: boolean;
}

interface MovableProps {
	id: string;
	/** Names a picture for keyboard users. Notes leave it out because their text takes focus. */
	label?: string;
	className?: string;
	style?: CSSProperties;
	children: ReactNode;
}

/** Drag to move, or focus a picture and use the arrow keys. Escape cancels a drag. */
export function Movable({ id, label, className = "", style, children }: MovableProps) {
	const drag = useRef<Drag | null>(null);

	useEffect(() => {
		const cancel = () => {
			const held = drag.current;
			drag.current = null;
			if (held?.moving) cancelMove(held.before);
		};
		const onKeyDown = (e: globalThis.KeyboardEvent) => {
			if (e.key === "Escape") cancel();
		};
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("blur", cancel);
		return () => {
			cancel();
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("blur", cancel);
		};
	}, []);

	const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
		// The canvas has already claimed the press for panning or drawing an arrow.
		if (e.defaultPrevented || e.button !== 0 || !e.isPrimary) return;
		// A note that is being edited keeps normal text selection.
		if (e.currentTarget.contains(document.activeElement) && !label) return;
		const board = e.currentTarget.closest<HTMLElement>("[data-board]");
		if (!board) return;
		const frame = board.getBoundingClientRect();
		const box = e.currentTarget.getBoundingClientRect();
		const scale = frame.width / board.offsetWidth;
		const center = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
		const before = getMoves();
		const origin = before[id] ?? { x: 0, y: 0 };
		drag.current = {
			pointer: e.pointerId,
			start: { x: e.clientX, y: e.clientY },
			origin,
			before,
			scale,
			// The middle of a piece stays on the board, so it can always be grabbed again.
			limits: {
				left: origin.x + (frame.left - center.x) / scale,
				right: origin.x + (frame.right - center.x) / scale,
				top: origin.y + (frame.top - center.y) / scale,
				bottom: origin.y + (frame.bottom - center.y) / scale,
			},
			moving: false,
		};
	};

	const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
		const held = drag.current;
		if (held?.pointer !== e.pointerId) return;
		const dx = e.clientX - held.start.x;
		const dy = e.clientY - held.start.y;
		if (!held.moving) {
			if (Math.hypot(dx, dy) < SLOP) return;
			held.moving = true;
			e.currentTarget.setPointerCapture(e.pointerId);
		}
		const { left, right, top, bottom } = held.limits;
		movePiece(id, {
			x: Math.min(right, Math.max(left, held.origin.x + dx / held.scale)),
			y: Math.min(bottom, Math.max(top, held.origin.y + dy / held.scale)),
		});
	};

	const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
		const held = drag.current;
		if (held?.pointer !== e.pointerId) return;
		drag.current = null;
		if (held.moving) {
			commitMove(held.before);
			return;
		}
		// A plain click on a note starts editing at the end of its text.
		const text = e.currentTarget.querySelector<HTMLElement>("[contenteditable]");
		if (!text) return;
		text.focus({ preventScroll: true });
		window.getSelection()?.selectAllChildren(text);
		window.getSelection()?.collapseToEnd();
	};

	const onPointerLost = (e: PointerEvent<HTMLDivElement>) => {
		const held = drag.current;
		if (held?.pointer !== e.pointerId) return;
		drag.current = null;
		if (held.moving) cancelMove(held.before);
	};

	const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		if (!label || e.metaKey || e.ctrlKey || e.altKey) return;
		const step = e.shiftKey ? 50 : 10;
		const steps: Record<string, [number, number]> = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, -step],
			ArrowDown: [0, step],
		};
		const by = steps[e.key];
		if (!by) return;
		e.preventDefault();
		const before = getMoves();
		const { x, y } = before[id] ?? { x: 0, y: 0 };
		movePiece(id, { x: x + by[0], y: y + by[1] });
		commitMove(before);
	};

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: pictures get a role and keyboard movement below
		<div
			data-piece={id}
			{...(label
				? { role: "group", tabIndex: 0, "aria-label": `${label}. Arrow keys move it.` }
				: {})}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onPointerCancel={onPointerLost}
			onLostPointerCapture={onPointerLost}
			onMouseDown={(e) => {
				// Otherwise the browser selects note text instead of dragging it.
				if (!(label || e.currentTarget.contains(document.activeElement))) e.preventDefault();
			}}
			onKeyDown={onKeyDown}
			className={`absolute touch-none cursor-grab active:cursor-grabbing ${className}`}
			style={style}
		>
			{children}
		</div>
	);
}
