import { type Box, clamp, type Point, type Size } from "./geometry";

/** Pan offset in screen pixels plus zoom: screen = world * z + (x, y). */
export interface View {
	x: number;
	y: number;
	z: number;
}

const MIN_ZOOM = 0.08;
const MAX_ZOOM = 4;
const MAX_FIT_ZOOM = 1.25;
/** Smallest zoom at which notes are still comfortable to read. */
const MIN_START_ZOOM = 0.8;
/** Room kept free for the header and the toolbar. */
const HEADER_HEIGHT = 72;
const TOOLBAR_HEIGHT = 84;

export function toWorld(view: View, screen: Point): Point {
	return { x: (screen.x - view.x) / view.z, y: (screen.y - view.y) / view.z };
}

/** Zooms while keeping the world point under `anchor` still. */
export function zoomAt(view: View, anchor: Point, factor: number): View {
	const z = clamp(view.z * factor, MIN_ZOOM, MAX_ZOOM);
	const world = toWorld(view, anchor);
	return { z, x: anchor.x - world.x * z, y: anchor.y - world.y * z };
}

export function centerOn(view: View, screen: Size, world: Point): View {
	return { z: view.z, x: screen.w / 2 - world.x * view.z, y: screen.h / 2 - world.y * view.z };
}

export function fitTo(content: Box, screen: Size): View {
	const side = screen.w < 720 ? 20 : 64;
	const roomX = screen.w - side * 2;
	const roomY = screen.h - HEADER_HEIGHT - TOOLBAR_HEIGHT;
	const z = clamp(
		Math.min(roomX / Math.max(1, content.w), roomY / Math.max(1, content.h)),
		MIN_ZOOM,
		MAX_FIT_ZOOM,
	);
	return {
		z,
		x: side + (roomX - content.w * z) / 2 - content.x * z,
		y: HEADER_HEIGHT + (roomY - content.h * z) / 2 - content.y * z,
	};
}

/** Shows the top left of `content` at a size that can be read, as wide as the screen allows. */
export function startAt(content: Box, screen: Size): View {
	const side = screen.w < 720 ? 20 : 64;
	const room = screen.w - side * 2;
	const z = clamp(room / Math.max(1, content.w), MIN_START_ZOOM, 1);
	const spare = Math.max(0, room - content.w * z);
	return { z, x: side + spare / 2 - content.x * z, y: HEADER_HEIGHT - content.y * z };
}

/** In-between view for animations. Zoom changes by ratio, so it feels steady to the eye. */
export function mixViews(from: View, to: View, screen: Size, t: number): View {
	const z = from.z * (to.z / from.z) ** t;
	const middle = { x: screen.w / 2, y: screen.h / 2 };
	const a = toWorld(from, middle);
	const b = toWorld(to, middle);
	// While zooming in, the centre has to travel mostly before the zoom, and vice versa.
	const travel = from.z === to.z ? t : (1 / z - 1 / from.z) / (1 / to.z - 1 / from.z);
	const center = { x: a.x + (b.x - a.x) * travel, y: a.y + (b.y - a.y) * travel };
	return centerOn({ x: 0, y: 0, z }, screen, center);
}
