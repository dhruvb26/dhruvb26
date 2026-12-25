import type { Author, DocumentFields, DocumentValue, Item } from "./items";

type RawDocument = Record<string, unknown>;

const DEFAULT_NOTE_WIDTH: Record<Author, number> = { you: 220, agent: 300 };
const DEFAULT_IMAGE_SIZE = { w: 240, h: 180 };

function isRecord(value: unknown): value is RawDocument {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toNumber(value: unknown, fallback = 0): number {
	const parsed = typeof value === "string" ? Number.parseFloat(value) : value;
	return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : fallback;
}

function toText(value: unknown): string {
	return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function toPosition(raw: RawDocument) {
	const by: Author = raw.by === "agent" ? "agent" : "you";
	return { by, x: toNumber(raw.x), y: toNumber(raw.y) };
}

function toPoints(value: unknown): number[] {
	if (!Array.isArray(value)) return [];
	const points = value.map((n) => toNumber(n));
	return points.length % 2 ? points.slice(0, -1) : points;
}

/**
 * Turns whatever is in the database into a typed item, or null when it is not something this
 * version can show. Documents come from two writers and older versions, so bad fields fall back to
 * defaults and unknown fields are carried along, never dropped.
 */
export function parseItem(raw: unknown): Item | null {
	if (!isRecord(raw)) return null;
	switch (raw.t) {
		case "note": {
			const position = toPosition(raw);
			const w = toNumber(raw.w, DEFAULT_NOTE_WIDTH[position.by]);
			return {
				...raw,
				...position,
				t: "note",
				w,
				text: toText(raw.text),
				open: raw.open !== false,
			};
		}
		case "title": {
			const position = toPosition(raw);
			return { ...raw, ...position, t: "title", text: toText(raw.text), sub: toText(raw.sub) };
		}
		case "img":
			return {
				...raw,
				...toPosition(raw),
				t: "img",
				w: toNumber(raw.w, DEFAULT_IMAGE_SIZE.w),
				h: toNumber(raw.h, DEFAULT_IMAGE_SIZE.h),
				caption: toText(raw.caption),
				mark: raw.mark === "pick" || raw.mark === "x" ? raw.mark : null,
				pixel: Boolean(raw.pixel),
			};
		case "link":
			if (typeof raw.a !== "string" || typeof raw.b !== "string") return null;
			return { ...raw, t: "link", a: raw.a, b: raw.b };
		case "ink": {
			const pts = toPoints(raw.pts);
			if (pts.length === 0) return null;
			return { ...raw, ...toPosition(raw), t: "ink", pts, open: raw.open !== false };
		}
		default:
			return null;
	}
}

/** The fields that turn `from` into `to`. Fields missing from `to` become null, which clears them. */
export function changedFields(from: Item, to: Item): DocumentFields {
	const before: Record<string, DocumentValue | undefined> = { ...from };
	const after: Record<string, DocumentValue | undefined> = { ...to };
	const fields: DocumentFields = {};
	for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
		if (before[key] !== after[key]) fields[key] = after[key] ?? null;
	}
	return fields;
}
