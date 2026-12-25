import type { View } from "../model/view";

const STORAGE_KEY = "wb-view";

function isView(value: unknown): value is View {
	if (typeof value !== "object" || value === null) return false;
	const { x, y, z }: Partial<Record<keyof View, unknown>> = value;
	return [x, y, z].every(Number.isFinite) && Number(z) > 0;
}

/** Where this browser last left the board, or null on a first visit. */
export function loadView(): View | null {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
		return isView(saved) ? saved : null;
	} catch {
		return null;
	}
}

export function saveView(view: View): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(view));
	} catch {
		// Not worth telling anyone: the board just opens fitted next time.
	}
}
