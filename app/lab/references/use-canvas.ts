import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { undoLast } from "./history";
import {
	boundCamera,
	boundPoint,
	type Camera,
	clamp,
	MAX_ZOOM,
	MIN_ZOOM,
	type Point,
	readLayout,
	writeLayout,
} from "./layout-store";
import { type CanvasLink, drawLink, linkCurve } from "./links";
import { type Anchor, getSelected, removeArrow, selectArrow } from "./notes-store";
import { type PenPoint, penArrow, pointOnCurve } from "./pen";
import { getMoves, subscribeMoves } from "./pieces-store";
import type { CanvasItem } from "./registry";

const FIT_PADDING = 48;
/** Keeps fitted items clear of the controls on the left. */
const CONTROLS_WIDTH = 48;
/** Keeps fitted items clear of Home and Sign Out at the bottom. */
const FOOTER_HEIGHT = 48;
/** Keeps fitted items clear of the lab links at the top. */
const HEADER_HEIGHT = 48;
/** Labels grow as the camera zooms out, up to this factor, so they stay readable. */
const MAX_LABEL_SCALE = 3;
const LABEL_HEIGHT = 32;
const SAVE_DELAY = 300;
/** Space kept above and below arrows for their handwriting when fitting. */
const NOTE_ROOM = 40;
const INTERACTIVE = "a, button, input, textarea, select, summary, [contenteditable]";

type Gesture =
	| { type: "pan"; pointer: number; last: Point }
	| { type: "draw"; pointer: number; start: Point; end: Point }
	| { type: "move"; pointer: number; id: string; last: Point }
	| { type: "pinch"; pointers: [number, number]; center: Point; distance: number };

interface SafariGestureEvent extends UIEvent {
	scale: number;
	clientX: number;
	clientY: number;
}

/** True when an element between the target and the canvas can still scroll in this direction. */
function nestedScrollerTakes(target: Element, root: Element, dx: number, dy: number) {
	for (let el: Element | null = target; el && el !== root; el = el.parentElement) {
		const horizontal = Math.abs(dx) > Math.abs(dy);
		const style = getComputedStyle(el);
		if (!/auto|scroll/.test(horizontal ? style.overflowX : style.overflowY)) continue;
		const position = horizontal ? el.scrollLeft : el.scrollTop;
		const limit = horizontal ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;
		const delta = horizontal ? dx : dy;
		if (delta < 0 ? position > 0 : position < limit - 1) return true;
	}
	return false;
}

interface Drawing {
	links: CanvasLink[];
	/** While true, dragging anywhere draws an arrow instead of panning or moving. */
	drawing: boolean;
	onDraw: (from: Anchor, to: Anchor, size: number) => void;
	onCancelDraw: () => void;
}

/** Shorter drags than this, in screen pixels, are treated as a slip. */
const MIN_ARROW = 24;

/** Arrows keep about the same size on screen, whatever the zoom they are drawn at. */
const penSize = (zoom: number) => clamp(0.75 / zoom, 0.6, 3);

/** Camera, gestures, and saved layout. Everything here bypasses React state on purpose. */
export function useCanvas(
	items: CanvasItem[],
	shellRef: RefObject<HTMLElement | null>,
	worldRef: RefObject<HTMLElement | null>,
	{ links, drawing, onDraw, onCancelDraw }: Drawing,
) {
	const camera = useRef<Camera>({ x: 0, y: 0, z: 1 });
	const positions = useRef(new Map<string, Point>());
	const nodes = useRef(new Map<string, HTMLElement>());
	const sizes = useRef(new Map<string, { width: number; height: number }>());
	const linkNodes = useRef(new Map<string, SVGGElement>());
	const labelNodes = useRef(new Map<string, HTMLElement>());
	const draftNode = useRef<SVGPathElement>(null);
	const live = useRef({ links, drawing, onDraw, onCancelDraw });
	const allLinksDirty = useRef(true);
	const dirty = useRef(new Set<string>());
	const frame = useRef(0);
	const saveTimer = useRef(0);

	const registerNode = useCallback((id: string, node: HTMLElement | null) => {
		if (node) nodes.current.set(id, node);
		else nodes.current.delete(id);
	}, []);

	const registerLink = useCallback((id: string, node: SVGGElement | null) => {
		if (node) linkNodes.current.set(id, node);
		else linkNodes.current.delete(id);
	}, []);

	const registerLabel = useCallback((id: string, node: HTMLElement | null) => {
		if (node) labelNodes.current.set(id, node);
		else labelNodes.current.delete(id);
	}, []);

	const curveOf = useCallback(({ from, to, bend }: CanvasLink) => {
		const place = ({ item, x, y, piece }: Anchor): PenPoint | null => {
			if (item === null) return [x, y];
			const p = positions.current.get(item);
			const size = sizes.current.get(item);
			if (!(p && size)) return null;
			const moved = (piece && getMoves()[piece]) || { x: 0, y: 0 };
			return [p.x + size.width * x + moved.x, p.y + size.height * y + moved.y];
		};
		const start = place(from);
		const end = place(to);
		return start && end ? linkCurve(start, end, bend) : null;
	}, []);

	const flush = useCallback(() => {
		frame.current = 0;
		const { x, y, z } = camera.current;
		const world = worldRef.current;
		if (world) {
			world.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
			world.style.setProperty("--label-scale", String(clamp(1 / z, 1, MAX_LABEL_SCALE)));
		}
		for (const id of dirty.current) {
			const p = positions.current.get(id);
			const node = nodes.current.get(id);
			if (p && node) node.style.transform = `translate(${p.x}px, ${p.y}px)`;
		}
		const moved = ({ item }: Anchor) => item !== null && dirty.current.has(item);
		for (const link of live.current.links) {
			if (!(allLinksDirty.current || moved(link.from) || moved(link.to))) continue;
			const node = linkNodes.current.get(link.id);
			const curve = curveOf(link);
			if (node && curve) drawLink(node, labelNodes.current.get(link.id), link, curve);
		}
		allLinksDirty.current = false;
		dirty.current.clear();
	}, [worldRef, curveOf]);

	const save = useCallback(() => {
		if (!saveTimer.current) return;
		window.clearTimeout(saveTimer.current);
		saveTimer.current = 0;
		writeLayout({ camera: camera.current, positions: Object.fromEntries(positions.current) });
	}, []);

	const changed = useCallback(() => {
		if (!frame.current) frame.current = requestAnimationFrame(flush);
		window.clearTimeout(saveTimer.current);
		saveTimer.current = window.setTimeout(save, SAVE_DELAY);
	}, [flush, save]);

	const panBy = useCallback(
		(dx: number, dy: number) => {
			const c = camera.current;
			camera.current = boundCamera({ x: c.x + dx, y: c.y + dy, z: c.z });
			changed();
		},
		[changed],
	);

	/** Zooms while keeping the canvas point under `anchor` (shell pixels) fixed. */
	const zoomAt = useCallback(
		(factor: number, anchor?: Point) => {
			const shell = shellRef.current;
			if (!(shell && Number.isFinite(factor))) return;
			const at = anchor ?? { x: shell.clientWidth / 2, y: shell.clientHeight / 2 };
			const c = camera.current;
			const z = clamp(c.z * factor, MIN_ZOOM, MAX_ZOOM);
			const ratio = z / c.z;
			camera.current = boundCamera({
				x: at.x - (at.x - c.x) * ratio,
				y: at.y - (at.y - c.y) * ratio,
				z,
			});
			changed();
		},
		[changed, shellRef],
	);

	const moveItem = useCallback(
		(id: string, dx: number, dy: number) => {
			const p = positions.current.get(id);
			if (!p) return;
			positions.current.set(id, boundPoint({ x: p.x + dx, y: p.y + dy }));
			dirty.current.add(id);
			changed();
		},
		[changed],
	);

	const fitAll = useCallback(() => {
		const shell = shellRef.current;
		if (!shell || positions.current.size === 0) return;
		let left = Number.POSITIVE_INFINITY;
		let top = Number.POSITIVE_INFINITY;
		let right = Number.NEGATIVE_INFINITY;
		let bottom = Number.NEGATIVE_INFINITY;
		for (const [id, p] of positions.current) {
			const size = sizes.current.get(id);
			if (!size) continue;
			left = Math.min(left, p.x);
			top = Math.min(top, p.y - LABEL_HEIGHT * MAX_LABEL_SCALE);
			right = Math.max(right, p.x + size.width);
			bottom = Math.max(bottom, p.y + size.height);
		}
		if (!Number.isFinite(left)) return;
		for (const link of live.current.links) {
			const curve = curveOf(link);
			if (!curve) continue;
			for (const t of [0.25, 0.5, 0.75]) {
				const [x, y] = pointOnCurve(curve, t);
				left = Math.min(left, x);
				right = Math.max(right, x);
				top = Math.min(top, y - NOTE_ROOM);
				bottom = Math.max(bottom, y + NOTE_ROOM);
			}
		}
		const width = right - left;
		const height = bottom - top;
		const z = clamp(
			Math.min(
				(shell.clientWidth - CONTROLS_WIDTH - FIT_PADDING * 2) / width,
				(shell.clientHeight - HEADER_HEIGHT - FOOTER_HEIGHT - FIT_PADDING * 2) / height,
			),
			MIN_ZOOM,
			1,
		);
		camera.current = boundCamera({
			x: (shell.clientWidth + CONTROLS_WIDTH - width * z) / 2 - left * z,
			y: (shell.clientHeight + HEADER_HEIGHT - FOOTER_HEIGHT - height * z) / 2 - top * z,
			z,
		});
		changed();
	}, [changed, shellRef, curveOf]);

	const resetCamera = useCallback(() => {
		camera.current = {
			x: CONTROLS_WIDTH + FIT_PADDING,
			y: HEADER_HEIGHT + FIT_PADDING + LABEL_HEIGHT,
			z: 1,
		};
		changed();
	}, [changed]);

	const centerOn = useCallback(
		(id: string) => {
			const shell = shellRef.current;
			const p = positions.current.get(id);
			const size = sizes.current.get(id);
			if (!(shell && p && size)) return;
			const { z } = camera.current;
			camera.current = boundCamera({
				x: shell.clientWidth / 2 - (p.x + size.width / 2) * z,
				y: shell.clientHeight / 2 - (p.y + size.height / 2) * z,
				z,
			});
			changed();
		},
		[changed, shellRef],
	);

	// Runs before items are placed. New arrows must not reload the saved camera or positions.
	useLayoutEffect(() => {
		live.current = { links, drawing, onDraw, onCancelDraw };
		allLinksDirty.current = true;
		if (!frame.current) frame.current = requestAnimationFrame(flush);
	}, [links, drawing, onDraw, onCancelDraw, flush]);

	// Arrows drawn onto a board piece follow it while it is dragged.
	useEffect(
		() =>
			subscribeMoves(() => {
				allLinksDirty.current = true;
				if (!frame.current) frame.current = requestAnimationFrame(flush);
			}),
		[flush],
	);

	// Place items from the registry, then apply whatever saved layout still matches it.
	useLayoutEffect(() => {
		const measure = (id: string, node: HTMLElement) =>
			sizes.current.set(id, { width: node.offsetWidth, height: node.offsetHeight });
		const saved = readLayout(new Set(items.map((item) => item.id)));
		const added: string[] = [];
		positions.current.clear();
		sizes.current.clear();
		for (const { id, x, y } of items) {
			const restored = saved?.positions[id];
			if (saved && !restored) added.push(id);
			positions.current.set(id, restored ?? { x, y });
			dirty.current.add(id);
			const node = nodes.current.get(id);
			if (node) measure(id, node);
		}
		if (saved) {
			camera.current = saved.camera;
			if (added[0]) centerOn(added[0]);
		} else {
			fitAll();
		}
		flush();

		const observer = new ResizeObserver((entries) => {
			for (const { target } of entries) {
				const node = target as HTMLElement;
				if (!node.dataset.item) continue;
				measure(node.dataset.item, node);
				dirty.current.add(node.dataset.item);
			}
			if (!frame.current) frame.current = requestAnimationFrame(flush);
		});
		for (const node of nodes.current.values()) observer.observe(node);
		return () => observer.disconnect();
	}, [items, centerOn, fitAll, flush]);

	useEffect(() => {
		const shell = shellRef.current;
		if (!shell) return;
		const abort = new AbortController();
		const { signal } = abort;
		const touches = new Map<number, Point>();
		let gesture: Gesture | null = null;
		let spaceHeld = false;
		let suppressClick = false;
		let safariScale = 1;
		let topLayer = 0;
		/** Overlapping items stay reachable: whichever was used last sits on top. */
		const raise = (id: string) => {
			const node = nodes.current.get(id);
			topLayer += 1;
			if (node) node.style.zIndex = String(topLayer);
		};

		const local = (e: { clientX: number; clientY: number }): Point => {
			const box = shell.getBoundingClientRect();
			return { x: e.clientX - box.left, y: e.clientY - box.top };
		};
		const toCanvas = (p: Point): Point => {
			const { x, y, z } = camera.current;
			return { x: (p.x - x) / z, y: (p.y - y) / z };
		};
		const pieceAt = (p: Point, item: string | null) => {
			const box = shell.getBoundingClientRect();
			const { x, y, z } = camera.current;
			const under = document.elementsFromPoint(box.left + p.x * z + x, box.top + p.y * z + y);
			for (const el of under) {
				const piece = el.closest<HTMLElement>("[data-piece]");
				const owner = piece?.closest<HTMLElement>("[data-item]");
				if (piece && owner?.dataset.item === item) return piece.dataset.piece;
			}
			return undefined;
		};
		/** Attaches an arrow end to the top item under it, or to the bare canvas. */
		const anchorAt = ({ x, y }: Point): Anchor => {
			let anchor: Anchor = { item: null, x, y };
			let top = -1;
			for (const [id, p] of positions.current) {
				const size = sizes.current.get(id);
				const layer = Number(nodes.current.get(id)?.style.zIndex) || 0;
				if (!size || layer < top) continue;
				const at = { x: (x - p.x) / size.width, y: (y - p.y) / size.height };
				if (at.x < 0 || at.x > 1 || at.y < 0 || at.y > 1) continue;
				anchor = { item: id, ...at };
				top = layer;
			}
			const size = anchor.item === null ? undefined : sizes.current.get(anchor.item);
			const piece = pieceAt({ x, y }, anchor.item);
			if (!(size && piece)) return anchor;
			const moved = getMoves()[piece] ?? { x: 0, y: 0 };
			return {
				...anchor,
				x: anchor.x - moved.x / size.width,
				y: anchor.y - moved.y / size.height,
				piece,
			};
		};
		const finishDraw = ({ start, end }: { start: Point; end: Point }) => {
			const { z } = camera.current;
			if (Math.hypot(end.x - start.x, end.y - start.y) * z < MIN_ARROW) return;
			live.current.onDraw(anchorAt(start), anchorAt(end), penSize(z));
		};
		const capture = (id: number) => {
			try {
				shell.setPointerCapture(id);
			} catch {
				// The pointer may already be gone.
			}
		};
		const endGesture = () => {
			const held = gesture;
			gesture = null;
			draftNode.current?.removeAttribute("d");
			if (!held) return;
			for (const id of held.type === "pinch" ? held.pointers : [held.pointer]) {
				if (shell.hasPointerCapture(id)) shell.releasePointerCapture(id);
			}
		};
		const cancelAll = () => {
			endGesture();
			touches.clear();
			spaceHeld = false;
		};

		const startPinch = () => {
			const [first, second] = [...touches];
			if (!(first && second)) return;
			endGesture();
			const [a, b] = [first[1], second[1]];
			gesture = {
				type: "pinch",
				pointers: [first[0], second[0]],
				center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
				distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
			};
			capture(first[0]);
			capture(second[0]);
			suppressClick = true;
		};

		const onPointerDown = (e: PointerEvent) => {
			const target = e.target as Element;
			suppressClick = false;
			const at = local(e);
			if (e.pointerType === "touch") {
				touches.set(e.pointerId, at);
				if (touches.size === 2) {
					startPinch();
					return;
				}
			}
			if (gesture || target.closest("[data-controls]")) return;

			// Explicit pans win over everything underneath them.
			if (e.button === 1 || (e.button === 0 && spaceHeld)) {
				e.preventDefault();
				suppressClick = true;
				gesture = { type: "pan", pointer: e.pointerId, last: at };
				capture(e.pointerId);
				return;
			}
			if (e.button !== 0) return;
			if (live.current.drawing) {
				e.preventDefault();
				suppressClick = true;
				gesture = { type: "draw", pointer: e.pointerId, start: toCanvas(at), end: toCanvas(at) };
				capture(e.pointerId);
				return;
			}
			if (target.closest("[data-label], [data-delete]")) return;
			const arrow = target.closest<SVGElement>("[data-arrow]")?.dataset.arrow;
			selectArrow(arrow ?? null);
			if (arrow) return;
			const handle = target.closest<HTMLElement>("[data-handle]");
			if (handle?.dataset.handle) {
				raise(handle.dataset.handle);
				gesture = { type: "move", pointer: e.pointerId, id: handle.dataset.handle, last: at };
				capture(e.pointerId);
			} else if (!target.closest("[data-item]")) {
				gesture = { type: "pan", pointer: e.pointerId, last: at };
				capture(e.pointerId);
			}
		};

		const onPointerMove = (e: PointerEvent) => {
			const at = local(e);
			if (touches.has(e.pointerId)) touches.set(e.pointerId, at);
			if (!gesture) return;
			if (gesture.type === "pinch") {
				const a = touches.get(gesture.pointers[0]);
				const b = touches.get(gesture.pointers[1]);
				if (!(a && b)) return;
				const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
				const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;
				panBy(center.x - gesture.center.x, center.y - gesture.center.y);
				zoomAt(distance / gesture.distance, center);
				gesture.center = center;
				gesture.distance = distance;
				return;
			}
			if (gesture.pointer !== e.pointerId) return;
			if (gesture.type === "draw") {
				gesture.end = toCanvas(at);
				const { start, end } = gesture;
				const curve = linkCurve([start.x, start.y], [end.x, end.y]);
				draftNode.current?.setAttribute("d", penArrow(curve, 1, penSize(camera.current.z)));
				return;
			}
			const dx = at.x - gesture.last.x;
			const dy = at.y - gesture.last.y;
			gesture.last = at;
			if (gesture.type === "pan") panBy(dx, dy);
			else moveItem(gesture.id, dx / camera.current.z, dy / camera.current.z);
		};

		const onPointerEnd = (e: PointerEvent) => {
			touches.delete(e.pointerId);
			if (!gesture) return;
			const owns =
				gesture.type === "pinch"
					? gesture.pointers.includes(e.pointerId)
					: gesture.pointer === e.pointerId;
			if (!owns) return;
			const finished = gesture;
			endGesture();
			if (finished.type === "draw" && e.type === "pointerup") finishDraw(finished);
		};

		const onWheel = (e: WheelEvent) => {
			const target = e.target as Element;
			const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? shell.clientHeight : 1;
			const dx = e.deltaX * unit;
			const dy = e.deltaY * unit;
			if (e.ctrlKey || e.metaKey) {
				e.preventDefault();
				zoomAt(Math.exp(-clamp(dy, -60, 60) * 0.01), local(e));
				return;
			}
			if (nestedScrollerTakes(target, shell, dx, dy)) return;
			e.preventDefault();
			// Mouse wheels only report vertical movement, so Shift turns it sideways.
			if (e.shiftKey && dx === 0) panBy(-dy, 0);
			else panBy(-dx, -dy);
		};

		// Safari reports trackpad pinch as its own gesture events instead of Ctrl + wheel.
		const onSafariStart = (e: Event) => {
			e.preventDefault();
			safariScale = 1;
		};
		const onSafariChange = (e: Event) => {
			e.preventDefault();
			if (touches.size > 0) return;
			const { scale, clientX, clientY } = e as SafariGestureEvent;
			zoomAt(scale / safariScale, local({ clientX, clientY }));
			safariScale = scale;
		};

		const onClick = (e: MouseEvent) => {
			if (!suppressClick) return;
			suppressClick = false;
			e.preventDefault();
			e.stopPropagation();
		};

		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape" && live.current.drawing) {
				endGesture();
				live.current.onCancelDraw();
				return;
			}
			const chosen = getSelected();
			if (chosen && !document.activeElement?.closest("[contenteditable], input, textarea")) {
				if (e.key === "Escape") selectArrow(null);
				if (e.key === "Delete" || e.key === "Backspace") {
					e.preventDefault();
					removeArrow(chosen);
					shell.focus({ preventScroll: true });
					return;
				}
			}
			if (e.key === " " && !document.activeElement?.closest(INTERACTIVE)) {
				e.preventDefault();
				spaceHeld = true;
				return;
			}
			if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key === "z") {
				if (!document.activeElement?.closest(INTERACTIVE) && undoLast()) e.preventDefault();
				return;
			}
			if (e.ctrlKey || e.metaKey || e.altKey) return;
			const active = document.activeElement as HTMLElement | null;
			const handleId = active?.dataset.handle;
			if (!(handleId || active === shell)) return;
			const step = e.shiftKey ? 100 : 20;
			const arrows: Record<string, [number, number]> = {
				ArrowLeft: [-step, 0],
				ArrowRight: [step, 0],
				ArrowUp: [0, -step],
				ArrowDown: [0, step],
			};
			const arrow = arrows[e.key];
			if (arrow) {
				e.preventDefault();
				if (handleId) moveItem(handleId, ...arrow);
				else panBy(-arrow[0] * 2, -arrow[1] * 2);
			} else if (e.key === "+" || e.key === "=") zoomAt(1.2);
			else if (e.key === "-") zoomAt(1 / 1.2);
			else if (e.key === "0") resetCamera();
			else if (e.key === "1") fitAll();
		};
		const onKeyUp = (e: KeyboardEvent) => {
			if (e.key === " ") spaceHeld = false;
		};

		// Bring keyboard focus into view with the camera, never by scrolling the page.
		const onFocusIn = (e: FocusEvent) => {
			const target = e.target as HTMLElement;
			const item = target.closest<HTMLElement>("[data-item]");
			if (!(item?.dataset.item && target.matches(":focus-visible"))) return;
			raise(item.dataset.item);
			const box = target.getBoundingClientRect();
			const view = shell.getBoundingClientRect();
			const visible =
				box.left >= view.left &&
				box.right <= view.right &&
				box.top >= view.top &&
				box.bottom <= view.bottom;
			if (visible) return;
			panBy(
				(view.left + view.right) / 2 - (box.left + box.right) / 2,
				(view.top + view.bottom) / 2 - (box.top + box.bottom) / 2,
			);
		};
		const onScroll = () => {
			shell.scrollLeft = 0;
			shell.scrollTop = 0;
		};
		const onHidden = () => {
			if (document.visibilityState !== "hidden") return;
			cancelAll();
			save();
		};

		shell.addEventListener("pointerdown", onPointerDown, { signal });
		shell.addEventListener("pointermove", onPointerMove, { signal });
		shell.addEventListener("pointerup", onPointerEnd, { signal });
		shell.addEventListener("pointercancel", onPointerEnd, { signal });
		shell.addEventListener("lostpointercapture", onPointerEnd, { signal });
		shell.addEventListener("wheel", onWheel, { signal, passive: false });
		shell.addEventListener("gesturestart", onSafariStart, { signal, passive: false });
		shell.addEventListener("gesturechange", onSafariChange, { signal, passive: false });
		shell.addEventListener("click", onClick, { signal, capture: true });
		shell.addEventListener("auxclick", onClick, { signal, capture: true });
		shell.addEventListener("focusin", onFocusIn, { signal });
		shell.addEventListener("scroll", onScroll, { signal });
		// Stops middle-click autoscroll.
		shell.addEventListener("mousedown", (e) => e.button === 1 && e.preventDefault(), { signal });
		window.addEventListener("keydown", onKeyDown, { signal });
		window.addEventListener("keyup", onKeyUp, { signal });
		window.addEventListener("blur", cancelAll, { signal });
		window.addEventListener("pagehide", save, { signal });
		document.addEventListener("visibilitychange", onHidden, { signal });

		// Keeps a sideways trackpad pan from turning into browser Back.
		const roots = [document.documentElement, document.body];
		const previous = roots.map((el) => el.style.overscrollBehaviorX);
		for (const el of roots) el.style.overscrollBehaviorX = "none";

		return () => {
			cancelAll();
			abort.abort();
			save();
			cancelAnimationFrame(frame.current);
			frame.current = 0;
			roots.forEach((el, i) => {
				el.style.overscrollBehaviorX = previous[i] ?? "";
			});
		};
	}, [shellRef, panBy, zoomAt, moveItem, fitAll, resetCamera, save]);

	return { registerNode, registerLink, registerLabel, draftNode, zoomAt, fitAll, resetCamera };
}
