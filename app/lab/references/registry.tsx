import type { ComponentType } from "react";
import type { CanvasLink, InkColors } from "./links";
import { type PinProps, PinReference } from "./pin-reference";
import { BOARD_COLORS, BOARD_WIDTH, VisionBoard } from "./vision-board";

export interface CanvasItem {
	/** Stable key for the saved position. Never reuse or change it. */
	id: string;
	/** Shown above the preview and copied on click, so it must be unique. */
	name: string;
	component: ComponentType;
	/** Starting position in canvas pixels. */
	x: number;
	y: number;
	width: number;
	/** Set when the item keeps its own colours in every theme, so arrows on it stay readable. */
	colors?: InkColors;
}

const WIDTH = 400;

function pin(id: string, name: string, x: number, y: number, props: PinProps): CanvasItem {
	return { id, name, x, y, width: WIDTH, component: () => <PinReference {...props} /> };
}

/**
 * Add, rename, or remove items here. Boards sit to the right of the references. Pin images load from Pinterest and are not copied into
 * the repo. The top row is golden film and quiet editorial, the bottom is lifestyle and handmade.
 */
export const references: CanvasItem[] = [
	pin("film-nine-grid", "Nine grid", 0, 0, {
		pinId: "1099582065802541240",
		image: "c7/ae/e7/c7aee78fbb87dee7430f355403d2d658",
		size: [736, 736],
		alt: "Square grid of nine dim, golden film photos of people outdoors",
		note: "Same light in every photo. No gaps, no text.",
	}),
	pin("film-tall-columns", "Tall columns", 440, 0, {
		pinId: "658158933097466932",
		image: "75/3a/d4/753ad4f9f83ec173653d2e62f7539c5a",
		size: [736, 1308],
		alt: "Two uneven columns of sunset, river, car, and sea photos",
		note: "Two uneven columns. Sunset colours tie it together.",
	}),
	pin("film-strip", "Film strip", 880, 0, {
		pinId: "627478160610567124",
		image: "db/8e/ea/db8eeac7648332554cc494c25676c093",
		size: [736, 1308],
		alt: "Stacked black film strips holding wide photos",
		note: "Black film borders make mixed photos feel like one roll.",
	}),
	pin("quiet-stepped-grid", "Stepped grid", 1440, 0, {
		pinId: "230246599696190082",
		image: "62/1a/25/621a25858dbac5e0796caaa7c92db631",
		size: [720, 898],
		alt: "White page with small photos in a grid that leaves some cells empty",
		note: "Empty cells do the work. Small type at the edges.",
	}),
	pin("quiet-floating", "Floating prints", 1880, 0, {
		pinId: "964192601467526068",
		image: "80/02/7b/80027b1e066af5d80bd4f1260722db92",
		size: [736, 919],
		alt: "Muted prints of different sizes floating on a warm off-white page",
		note: "Mixed sizes on one ground, running off the edge.",
	}),
	pin("quiet-overlap", "Overlapping pile", 2320, 0, {
		pinId: "477311260533775619",
		image: "ef/98/17/ef981765446e5c55d622df92e52b6dcf",
		size: [736, 1308],
		alt: "Black and white and colour photos overlapping in the centre of a grey page",
		note: "Photos overlap in one pile with wide margins around it.",
	}),
	pin("life-tight-mosaic", "Tight mosaic", 0, 960, {
		pinId: "698480223501423369",
		image: "63/85/3c/63853cfc0c6f947ab18566f5a6b83d55",
		size: [675, 1200],
		alt: "Edge-to-edge mosaic of training, food, tennis, driving, and beach photos",
		note: "Goals shown as moments from your own point of view.",
	}),
	pin("life-neutral-columns", "Neutral columns", 440, 960, {
		pinId: "656047870765815039",
		image: "ed/0b/a0/ed0ba0ad624579749387cd08c6b349b2",
		size: [675, 1200],
		alt: "Two columns of neutral photos of reading, running, stretching, and climbing",
		note: "Fewer, larger photos in neutral tones.",
	}),
	pin("hand-notes", "Handwritten notes", 1000, 960, {
		pinId: "1002050985869445528",
		image: "55/a8/52/55a8522ec820665bf292c02f248cac41",
		size: [736, 1308],
		alt: "Photos on paper with handwritten goals in French around them",
		note: "Handwriting around a few photos, with lots of paper showing.",
	}),
	pin("hand-polaroids", "Flash polaroids", 1440, 960, {
		pinId: "643170390576493103",
		image: "9d/ba/51/9dba51c615e88918ee500b30f78873c2",
		size: [736, 1308],
		alt: "Tilted flash polaroids of friends on a dark background with orange lettering",
		note: "Suits flash photos of people you love.",
	}),
	pin("hand-cutouts", "Object cutouts", 1880, 960, {
		pinId: "618822805094940092",
		image: "e3/44/4f/e3444f9434511a9e52afe11500cc0141",
		size: [675, 1200],
		alt: "Cut-out clothes, books, shoes, a passport, and a suitcase on light grey",
		note: "Goals become objects: a watch, a gi, a guitar, a passport.",
	}),
	{
		id: "board-stepped-cutouts",
		name: "2027 board · one",
		component: VisionBoard,
		x: 2880,
		y: 0,
		width: BOARD_WIDTH,
		colors: BOARD_COLORS,
	},
];

/** What each reference gave the board. The wording can be edited on the canvas. */
export const links: CanvasLink[] = [
	{
		id: "why-stepped-grid",
		from: { item: "quiet-stepped-grid", x: 0.6, y: -0.16 },
		to: { item: "board-stepped-cutouts", x: 0.3, y: -0.09 },
		bend: [
			[250, -330],
			[-350, -330],
		],
		size: 2.6,
		text: "Square photos, with gaps on purpose",
	},
	{
		id: "why-cutouts",
		from: { item: "hand-cutouts", x: 1.05, y: 0.4 },
		to: { item: "board-stepped-cutouts", x: -0.02, y: 0.72 },
		bend: [
			[180, 240],
			[-200, 240],
		],
		size: 2.6,
		text: "Goals become cutouts",
	},
	{
		id: "why-handwriting",
		from: { item: "hand-notes", x: 0.6, y: 1.04 },
		to: { item: "board-stepped-cutouts", x: 0.25, y: 1.03 },
		bend: [
			[350, 330],
			[-150, 520],
		],
		size: 2.6,
		text: "Handwriting says why, never what",
	},
	{
		id: "why-real-moments",
		from: { item: "life-neutral-columns", x: 0.5, y: 1.04 },
		to: { item: "board-stepped-cutouts", x: 0.6, y: 1.03 },
		bend: [
			[500, 760],
			[-150, 1000],
		],
		size: 2.6,
		text: "Real moments, caught mid-move",
	},
];
