export interface Point {
	x: number;
	y: number;
}

export interface Camera extends Point {
	z: number;
}

export interface SavedLayout {
	camera: Camera;
	positions: Record<string, Point>;
}

const KEY = "dhruvb26:lab-references:layout";
const VERSION = 1;
const MAX_CHARS = 50_000;
const MAX_COORDINATE = 50_000;
export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 3;

export const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));

const coordinate = (value: number) => clamp(value, -MAX_COORDINATE, MAX_COORDINATE);

export const boundPoint = (p: Point): Point => ({ x: coordinate(p.x), y: coordinate(p.y) });

export const boundCamera = (c: Camera): Camera => ({
	...boundPoint(c),
	z: clamp(c.z, MIN_ZOOM, MAX_ZOOM),
});

export function isPoint(value: unknown): value is Point {
	if (typeof value !== "object" || value === null) return false;
	const { x, y } = value as Record<string, unknown>;
	return Number.isFinite(x) && Number.isFinite(y);
}

/** Returns null for anything missing, malformed, oversized, or from another version. */
export function readLayout(ids: Set<string>): SavedLayout | null {
	try {
		const raw = window.localStorage.getItem(KEY);
		if (!raw || raw.length > MAX_CHARS) return null;
		const data = JSON.parse(raw);
		if (data?.version !== VERSION) return null;
		if (!(isPoint(data.camera) && Number.isFinite((data.camera as Camera).z))) return null;
		const positions: Record<string, Point> = {};
		for (const [id, point] of Object.entries(data.positions ?? {})) {
			if (ids.has(id) && isPoint(point)) positions[id] = boundPoint(point);
		}
		return { camera: boundCamera(data.camera as Camera), positions };
	} catch {
		return null;
	}
}

export function writeLayout({ camera, positions }: SavedLayout) {
	try {
		window.localStorage.setItem(KEY, JSON.stringify({ version: VERSION, camera, positions }));
	} catch {
		// Storage can be full or blocked. The canvas still works, it just won't remember the layout.
	}
}
