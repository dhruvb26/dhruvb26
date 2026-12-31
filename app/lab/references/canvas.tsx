"use client";

import { GripVertical, Maximize, Minus, MoveUpRight, Plus, RotateCcw } from "lucide-react";
import { memo, type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { EditableText } from "./editable-text";
import { type CanvasLink, fromDrawn } from "./links";
import { type Anchor, addArrow, useNotes, useSelected } from "./notes-store";
import type { CanvasItem } from "./registry";
import { DeleteButton, StrokeTarget } from "./selectable-stroke";
import { useCanvas } from "./use-canvas";

const focusOnMount = (input: HTMLInputElement | null) => input?.focus();

/** Click copies the exact name, so it can be pasted into chat to point at a reference. */
function ItemName({ name }: { name: string }) {
	const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
	const timer = useRef(0);

	useEffect(() => () => window.clearTimeout(timer.current), []);

	const copy = async () => {
		window.clearTimeout(timer.current);
		try {
			await navigator.clipboard.writeText(name);
			setStatus("copied");
			timer.current = window.setTimeout(() => setStatus("idle"), 1500);
		} catch {
			setStatus("failed");
		}
	};

	if (status === "failed") {
		return (
			<input
				readOnly
				ref={focusOnMount}
				value={name}
				aria-label="Copy failed. Select this name to copy it."
				onFocus={(e) => e.currentTarget.select()}
				onBlur={() => setStatus("idle")}
				className="min-w-0 flex-1 bg-background text-sm text-foreground"
			/>
		);
	}

	return (
		<div className="relative flex min-w-0">
			<button
				type="button"
				onClick={copy}
				className="min-w-0 cursor-default truncate text-left text-sm text-foreground"
			>
				{name}
			</button>
			<span role="status" className="sr-only">
				{status === "copied" ? `Copied ${name}` : ""}
			</span>
		</div>
	);
}

const Item = memo(function Item({
	item,
	registerNode,
}: {
	item: CanvasItem;
	registerNode: (id: string, node: HTMLElement | null) => void;
}) {
	const Preview = item.component;
	return (
		<div
			ref={(node) => registerNode(item.id, node)}
			data-item={item.id}
			className="absolute top-0 left-0"
			style={{ width: item.width }}
		>
			<div
				className="absolute bottom-full left-0 flex h-8 origin-bottom-left items-center gap-1.5"
				style={{
					width: "calc(100% / var(--label-scale, 1))",
					transform: "scale(var(--label-scale, 1))",
				}}
			>
				<button
					type="button"
					data-handle={item.id}
					aria-label={`Move ${item.name}`}
					aria-describedby="canvas-move-help"
					className="flex h-6 w-4 shrink-0 cursor-default touch-none items-center justify-center text-muted-foreground hover:text-foreground"
				>
					<GripVertical className="size-4" aria-hidden="true" />
				</button>
				<ItemName name={item.name} />
			</div>
			<div className="bg-background outline outline-border">
				<Preview />
			</div>
		</div>
	);
});

/** Hand-drawn arrows above the items. The canvas positions them, so they follow a moved item. */
const Links = memo(function Links({
	links,
	newest,
	registerLink,
	registerLabel,
	draftNode,
}: {
	links: CanvasLink[];
	/** The arrow that was just drawn, ready for typing. */
	newest: string | null;
	registerLink: (id: string, node: SVGGElement | null) => void;
	registerLabel: (id: string, node: HTMLElement | null) => void;
	draftNode: RefObject<SVGPathElement | null>;
}) {
	const selected = useSelected();
	const { text: wording } = useNotes();
	const ink = { strokeWidth: "calc(2px * var(--label-scale, 1))" };
	return (
		<div className="pointer-events-none absolute top-0 left-0 z-[100000]">
			{/* biome-ignore lint/a11y/noSvgWithoutTitle: a title would show as a tooltip on every arrow */}
			<svg
				width="1"
				height="1"
				fill="none"
				strokeLinecap="round"
				strokeLinejoin="round"
				className="absolute top-0 left-0 overflow-visible"
			>
				{links.map(({ id, text, colors }) => (
					<g key={id} ref={(node) => registerLink(id, node)}>
						{/* Keeps the line readable where it crosses a photo or a light board. */}
						<path
							className="stroke-background"
							style={{ strokeWidth: "calc(5px * var(--label-scale, 1))", stroke: colors?.paper }}
						/>
						<StrokeTarget
							id={id}
							label={`Arrow: ${wording[id] ?? text}`}
							selected={id === selected}
						/>
						<path className="stroke-foreground" style={{ ...ink, stroke: colors?.ink }} />
					</g>
				))}
				<path ref={draftNode} className="stroke-foreground" style={ink} />
			</svg>
			{links.map(({ id, text, colors }) => (
				<div
					key={id}
					ref={(node) => registerLabel(id, node)}
					data-label
					className="group pointer-events-auto absolute top-0 left-0 flex origin-top-left items-center"
				>
					<EditableText
						id={id}
						text={text}
						label="Arrow text"
						startFocused={id === newest}
						style={{ color: colors?.ink, backgroundColor: colors?.paper }}
						className="min-w-6 rounded-sm bg-background px-1.5 text-center text-base text-foreground empty:opacity-0 empty:before:text-muted-foreground empty:before:content-['Add_text'] hover:empty:opacity-100 focus:empty:opacity-100"
					/>
					<DeleteButton
						id={id}
						style={{ color: colors?.ink, backgroundColor: colors?.paper }}
						className={
							id === selected
								? "absolute -top-4 -right-4"
								: "absolute -top-4 -right-4 opacity-0 focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100"
						}
					/>
				</div>
			))}
		</div>
	);
});

export function Canvas({
	items,
	links,
	label,
}: {
	items: CanvasItem[];
	links: CanvasLink[];
	label: string;
}) {
	const shellRef = useRef<HTMLElement>(null);
	const worldRef = useRef<HTMLDivElement>(null);
	const [drawing, setDrawing] = useState(false);
	const [newest, setNewest] = useState<string | null>(null);
	const { arrows, hidden } = useNotes();
	const allLinks = useMemo(() => {
		const drawn = arrows.map((arrow) => {
			const inside = arrow.from.item === arrow.to.item;
			const item = inside ? items.find(({ id }) => id === arrow.from.item) : undefined;
			return fromDrawn(arrow, item?.colors);
		});
		return [...links.filter(({ id }) => !hidden.includes(id)), ...drawn];
	}, [items, links, arrows, hidden]);

	const onDraw = useCallback((from: Anchor, to: Anchor, size: number) => {
		const id = crypto.randomUUID();
		addArrow({ id, from, to, size });
		setNewest(id);
		setDrawing(false);
	}, []);
	const onCancelDraw = useCallback(() => setDrawing(false), []);

	const { registerNode, registerLink, registerLabel, draftNode, zoomAt, fitAll, resetCamera } =
		useCanvas(items, shellRef, worldRef, { links: allLinks, drawing, onDraw, onCancelDraw });

	const controls = [
		{ name: "Zoom out", icon: Minus, action: () => zoomAt(1 / 1.2) },
		{ name: "Zoom in", icon: Plus, action: () => zoomAt(1.2) },
		{ name: "Fit all", icon: Maximize, action: fitAll },
		{ name: "Reset camera", icon: RotateCcw, action: resetCamera },
	];

	return (
		<section
			ref={shellRef}
			// biome-ignore lint/a11y/noNoninteractiveTabindex: focus target for keyboard panning and zooming
			tabIndex={0}
			aria-label={label}
			aria-describedby="canvas-help"
			className={`fixed inset-0 touch-none overflow-hidden overscroll-none bg-background focus-visible:-outline-offset-2 ${
				drawing ? "cursor-crosshair select-none **:cursor-crosshair!" : "cursor-default"
			}`}
		>
			<p id="canvas-help" className="sr-only">
				Arrow keys pan, plus and minus zoom, 1 fits everything, 0 resets the camera.
			</p>
			<p id="canvas-move-help" className="sr-only">
				Drag, or use the arrow keys, to move this item. Hold Shift for bigger steps.
			</p>
			<div ref={worldRef} className="absolute top-0 left-0 origin-top-left">
				{items.map((item) => (
					<Item key={item.id} item={item} registerNode={registerNode} />
				))}
				<Links
					links={allLinks}
					newest={newest}
					registerLink={registerLink}
					registerLabel={registerLabel}
					draftNode={draftNode}
				/>
			</div>
			<div
				data-controls
				className="fixed top-6 left-6 z-10 flex flex-col rounded-md border bg-background p-1"
			>
				{controls.map(({ name, icon: Icon, action }) => (
					<Button
						key={name}
						variant="ghost"
						size="icon"
						aria-label={name}
						title={name}
						onClick={action}
					>
						<Icon aria-hidden="true" />
					</Button>
				))}
				<Button
					variant={drawing ? "secondary" : "ghost"}
					size="icon"
					aria-label="Draw arrow"
					title="Draw arrow"
					aria-pressed={drawing}
					onClick={() => setDrawing((on) => !on)}
				>
					<MoveUpRight aria-hidden="true" />
				</Button>
				<span
					role="status"
					className="pointer-events-none absolute top-1 left-full ml-2 flex h-9 items-center whitespace-nowrap rounded-md bg-background px-2 text-sm text-muted-foreground empty:hidden"
				>
					{drawing ? "Drag to draw an arrow. Esc to cancel." : ""}
				</span>
			</div>
		</section>
	);
}
