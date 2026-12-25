import { distance, lerp, type Point } from "../model/geometry";
import { toWorld } from "../model/view";
import { getBoard, setBoard } from "../state/board";
import { importImage } from "../state/connect";
import { draftNote, editNote } from "../state/item-actions";
import { panBy, zoomBy } from "../state/view-actions";
import { type Gesture, samplePointer } from "./gestures/gesture";
import { startGesture } from "./gestures/start-gesture";
import { hitTest } from "./hit-test";

const RIGHT_BUTTON = 2;
const WHEEL_ZOOM_SPEED = 0.01;
/** Mouse wheels jump in big steps; limit one step so zooming stays controllable. */
const MAX_WHEEL_ZOOM_STEP = 25;
const WHEEL_LINE_HEIGHT = 16;

const pointOf = (event: MouseEvent): Point => ({ x: event.clientX, y: event.clientY });

/** Follows two fingers: their midpoint pans, the distance between them zooms. */
function createPinch(first: Point, second: Point) {
	let center = lerp(first, second, 0.5);
	let spread = distance(first, second);
	return (a: Point, b: Point) => {
		const nextCenter = lerp(a, b, 0.5);
		const nextSpread = distance(a, b);
		panBy(nextCenter.x - center.x, nextCenter.y - center.y);
		if (spread > 0 && nextSpread > 0) zoomBy(nextSpread / spread, nextCenter);
		center = nextCenter;
		spread = nextSpread;
	};
}

function onWheel(event: WheelEvent): void {
	event.preventDefault();
	const scale = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? WHEEL_LINE_HEIGHT : 1;
	if (event.ctrlKey || event.metaKey) {
		const step = event.deltaY * scale;
		const limited = Math.max(-MAX_WHEEL_ZOOM_STEP, Math.min(MAX_WHEEL_ZOOM_STEP, step));
		zoomBy(Math.exp(-limited * WHEEL_ZOOM_SPEED), pointOf(event));
	} else {
		panBy(-event.deltaX * scale, -event.deltaY * scale);
	}
}

function onDoubleClick(event: MouseEvent): void {
	const { tool, view, editing } = getBoard();
	const hit = hitTest(pointOf(event));
	if (hit && hit.id === editing?.id) return;
	if (hit) editNote(hit.id);
	else if (tool === "select") draftNote(toWorld(view, pointOf(event)));
}

function onDrop(event: DragEvent): void {
	event.preventDefault();
	importImage(event.dataTransfer?.files[0]);
}

/** Capturing the pointer would swallow the click, so presses on a link are left to the browser. */
function isPressOnLink({ target, button }: PointerEvent): boolean {
	const { tool } = getBoard();
	return button === 0 && tool === "select" && target instanceof Element && !!target.closest("a");
}

/** Leaves the note being written, unless the press is inside it. Returns true if it is. */
function isPressInsideEditor(event: PointerEvent): boolean {
	const { editing } = getBoard();
	if (!editing) return false;
	if (hitTest(pointOf(event))?.id === editing.id) return true;
	if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
	return false;
}

/**
 * Connects everything the pointer can do to the stage. These are native listeners because the
 * wheel handler has to be non-passive, and because a whole gesture is easier to follow here than
 * spread over the components it touches. Returns a function that disconnects it all.
 */
export function attachPointerInput(stage: HTMLElement): () => void {
	const pointers = new Map<number, Point>();
	let gesture: Gesture | null = null;
	let pinch: ReturnType<typeof createPinch> | null = null;

	const finish = (complete: (gesture: Gesture) => void) => {
		const finished = gesture;
		gesture = null;
		if (finished) complete(finished);
		setBoard({ interaction: null });
	};

	const onPointerDown = (event: PointerEvent) => {
		if (event.button === RIGHT_BUTTON || isPressInsideEditor(event)) return;
		if (pointers.size === 0 && isPressOnLink(event)) return;
		pointers.set(event.pointerId, pointOf(event));
		stage.setPointerCapture(event.pointerId);
		if (pointers.size === 1) {
			gesture = startGesture(samplePointer(event));
		} else {
			finish((current) => current.cancel());
			const [first, second] = pointers.values();
			pinch = createPinch(first, second);
		}
	};

	const onPointerMove = (event: PointerEvent) => {
		if (!pointers.has(event.pointerId)) return;
		pointers.set(event.pointerId, pointOf(event));
		const [first, second] = pointers.values();
		if (pinch && second) pinch(first, second);
		else gesture?.move(samplePointer(event));
	};

	const lift = (event: PointerEvent, complete: (gesture: Gesture) => void) => {
		if (!pointers.delete(event.pointerId)) return;
		if (pointers.size < 2) pinch = null;
		finish(complete);
	};
	const onPointerUp = (event: PointerEvent) =>
		lift(event, (current) => current.end(samplePointer(event)));
	const onPointerCancel = (event: PointerEvent) => lift(event, (current) => current.cancel());
	const onDragOver = (event: DragEvent) => event.preventDefault();

	const listeners = new AbortController();
	const { signal } = listeners;
	stage.addEventListener("pointerdown", onPointerDown, { signal });
	stage.addEventListener("pointermove", onPointerMove, { signal });
	stage.addEventListener("pointerup", onPointerUp, { signal });
	stage.addEventListener("pointercancel", onPointerCancel, { signal });
	stage.addEventListener("dblclick", onDoubleClick, { signal });
	stage.addEventListener("wheel", onWheel, { signal, passive: false });
	stage.addEventListener("dragover", onDragOver, { signal });
	stage.addEventListener("drop", onDrop, { signal });
	return () => listeners.abort();
}
