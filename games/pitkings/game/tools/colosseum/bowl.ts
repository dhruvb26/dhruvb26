/**
 * The shape of the ruin: height of the stone at any distance and angle from the platform's centre.
 * Everything else (what is visible, where the sun's shadows fall, where people sit) follows from it.
 *
 * Metres. `across` runs right and `away` runs from the viewer. Angle 0 is straight behind the
 * platform. The near half is sunk and flattened, or it would hide the fight.
 */
import { ACROSS, DOWN } from "../../src/game/render/view";
import { hash, noise, smooth } from "./picture";

export const UP = 24;
const TAU = Math.PI * 2;

export type Part = "pit" | "parapet" | "seat" | "gallery" | "walk" | "crown" | "field";

export interface Spot {
	part: Part;
	height: number;
	/** Seat row, counted from the pit. */
	row: number;
	/** Metres from the inner edge of this part. */
	inward: number;
	/** The same part on the same row, however it is reached. */
	id: number;
}

const PIT_RADIUS = 8.35;
const PARAPET = 0.34;
export const SEAT_DEPTH = 0.5;
const SEAT_RISE = 0.32;
const LOWER_ROWS = 4;
const UPPER_ROWS = 2;
const LOWER_START = PIT_RADIUS + PARAPET;
const GALLERY = LOWER_START + LOWER_ROWS * SEAT_DEPTH;
export const GALLERY_HEIGHT = 1.05;
const UPPER_START = GALLERY + 0.3;
export const CROWN = UPPER_START + UPPER_ROWS * SEAT_DEPTH + 0.1;
const CROWN_DEPTH = 0.55;
/** One arch per bay. */
export const BAY = TAU / 46;
export const STOREY = 1.45;

/** 0 behind the platform, 1 right in front of it. */
export const nearness = (angle: number) => smooth(0.12, -0.8, Math.cos(angle));

/** Stairs cut the seats into wedges. */
export const isStair = (angle: number) => Math.abs(Math.sin(angle * 5.5)) < 0.07;

/** Where seats have fallen in and grass has taken over. */
export function isCollapsed(angle: number, row: number): boolean {
	if (row < LOWER_ROWS - 1) return false;
	return noise(angle * 5 + 30, row * 0.6, 61) > 0.72;
}

/** Height of the outer wall above its foot. It stands two storeys tall at the back left. */
export function crownHeight(angle: number): number {
	const bay = Math.floor(angle / BAY + 0.5);
	const degrees = (angle * 180) / Math.PI;
	if (Math.abs(degrees) > 104) return 0;
	const broken = noise(angle * 26 + 90, 0, 62) * 0.5 + hash(Math.floor(angle * 60), 63) * 0.12;
	const left = smooth(-100, -84, degrees) * (1 - smooth(-9, 1, degrees));
	const right = smooth(64, 72, degrees) * (1 - smooth(92, 100, degrees));
	const stub = 0.35 + hash(bay, 64) * 0.75;
	const steps = left > 0.05 ? left * STOREY * 1.95 : right > 0.05 ? right * STOREY * 1.15 : stub;
	return Math.max(0.1, steps - broken);
}

/** What stands at this distance and angle, and how high it is. */
export function spotAt(radius: number, angle: number): Spot {
	const near = nearness(angle);
	const sunk = -3.1 * near;
	const steep = 1 - 0.8 * near;
	const seatHeight = (row: number) => sunk + (0.02 + row * SEAT_RISE) * steep;
	if (radius < PIT_RADIUS) return { part: "pit", height: -8, row: 0, inward: radius, id: 0 };
	if (radius < LOWER_START) {
		const height = sunk + 0.42 * steep + 0.1 * near;
		return { part: "parapet", height, row: 0, inward: radius - PIT_RADIUS, id: 1 };
	}
	if (radius < GALLERY) {
		const row = Math.floor((radius - LOWER_START) / SEAT_DEPTH);
		const inward = radius - LOWER_START - row * SEAT_DEPTH;
		return { part: "seat", height: seatHeight(row), row, inward, id: 2 + row };
	}
	const gallery = seatHeight(LOWER_ROWS - 1) + GALLERY_HEIGHT * (1 - 0.86 * near);
	if (radius < UPPER_START) {
		return { part: "gallery", height: gallery, row: 0, inward: radius - GALLERY, id: 20 };
	}
	if (radius < CROWN) {
		const row = Math.min(UPPER_ROWS - 1, Math.floor((radius - UPPER_START) / SEAT_DEPTH));
		const inward = radius - UPPER_START - row * SEAT_DEPTH;
		const height = gallery + (0.02 + row * SEAT_RISE) * steep;
		return { part: "seat", height, row: LOWER_ROWS + row, inward, id: 21 + row };
	}
	const foot = gallery + UPPER_ROWS * SEAT_RISE * steep;
	const crown = crownHeight(angle);
	if (radius < CROWN + CROWN_DEPTH && crown > 0) {
		return { part: "crown", height: foot + crown, row: 0, inward: radius - CROWN, id: 40 };
	}
	return { part: "field", height: sunk - 0.6, row: 0, inward: radius - CROWN, id: 41 };
}

export const SEAT_ROWS = [
	...Array.from({ length: LOWER_ROWS }, (_, row) => ({ row, start: LOWER_START })),
	...Array.from({ length: UPPER_ROWS }, (_, row) => ({ row, start: UPPER_START })),
].map(({ row, start }, index) => ({
	index,
	radius: start + (row + 0.5) * SEAT_DEPTH,
}));

/** Screen offset from the platform's centre. */
export const onScreen = (radius: number, angle: number, height: number): [number, number] => [
	Math.sin(angle) * radius * ACROSS,
	-Math.cos(angle) * radius * DOWN - height * UP,
];

/** Horizontal direction to the sun (left, and a little beyond the platform) and how steep it is. */
export const SUN = { across: -0.88, away: 0.47, climb: 1.05 };

/** Is something between this point and the sun? */
export function isShaded(radius: number, angle: number, height: number): boolean {
	const across = Math.sin(angle) * radius;
	const away = Math.cos(angle) * radius;
	for (let step = 0.18; step < 6; step += 0.14) {
		const x = across + SUN.across * step;
		const y = away + SUN.away * step;
		const { height: stone } = spotAt(Math.hypot(x, y), Math.atan2(x, y));
		if (stone > height + step * SUN.climb + 0.04) return true;
	}
	return false;
}

export interface Hit {
	spot: Spot;
	/** Set when the pixel shows the upright face below `spot`, not its top. */
	isFace: boolean;
	radius: number;
	angle: number;
	/** Pixels below the top edge of a face. */
	below: number;
	/** Height of the exact point seen. */
	height: number;
}

/** What each pixel of one screen column shows, from the bottom up. `dx`, `top`, `bottom`: pixels. */
export function traceColumn(dx: number, top: number, bottom: number): (Hit | null)[] {
	const across = dx / ACROSS;
	const hits: (Hit | null)[] = new Array(bottom - top).fill(null);
	let filledTo = bottom;
	let previous: Spot | null = null;
	const step = 0.35 / DOWN;
	for (let away = -46; away < 24 && filledTo > top; away += step) {
		const radius = Math.hypot(across, away);
		const angle = Math.atan2(across, away);
		const spot = spotAt(radius, angle);
		const y = Math.round(-away * DOWN - spot.height * UP);
		const isStep = previous !== null && spot.id !== previous.id && spot.height > previous.height;
		for (let row = filledTo - 1; row >= Math.max(top, y); row--) {
			const below = row - y;
			const isFace = isStep && below > 0;
			hits[row - top] = { spot, isFace, radius, angle, below, height: spot.height - below / UP };
		}
		filledTo = Math.min(filledTo, y);
		previous = spot;
	}
	return hits;
}
