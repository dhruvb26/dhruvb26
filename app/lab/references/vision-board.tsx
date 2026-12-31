"use client";

import type { StaticImageData } from "next/image";
import Image from "next/image";
import { type CSSProperties, useState } from "react";
import bjj from "./assets/bjj.webp";
import food from "./assets/food.webp";
import guitar from "./assets/guitar.webp";
import jump from "./assets/jump.webp";
import nyc from "./assets/nyc.webp";
import sd from "./assets/sd.webp";
import sf from "./assets/sf.webp";
import swim from "./assets/swim.webp";
import train from "./assets/train.webp";
import varanasi from "./assets/varanasi.webp";
import { EditableText } from "./editable-text";
import type { Point } from "./layout-store";
import { Movable } from "./movable";
import { useNotes, useSelected } from "./notes-store";
import { type PenCurve, type PenPoint, pen, penArrow, penLoop, penStroke } from "./pen";
import { type Moves, useMoves } from "./pieces-store";
import { DeleteButton, StrokeTarget } from "./selectable-stroke";

export const BOARD_WIDTH = 2280;
const BOARD_HEIGHT = 1390;
const CELL = 220;
const STEP = 232;
const INK = "#23211e";
export const BOARD_COLORS = { ink: INK, paper: "#f5f3ee" };
const RED = "#c8412b";
const HIGHLIGHT = "#f7dc5e";
const POST_IT = "#fbeea6";
const PAPER = "radial-gradient(#d9d4c8 1.5px, transparent 1.5px) 0 0 / 29px 29px #f5f3ee";

/** Top left corner of a grid cell. Leaving cells empty is what makes the grid look stepped. */
const cell = (column: number, row: number) => ({ left: 80 + column * STEP, top: 150 + row * STEP });

interface Photo {
	id: string;
	image: StaticImageData;
	alt: string;
	at: [column: number, row: number];
}

const photos: Photo[] = [
	{ id: "sf", image: sf, alt: "Cable car climbing a San Francisco street", at: [0, 0] },
	{ id: "nyc", image: nyc, alt: "New York skyline at dusk", at: [1, 0] },
	{ id: "sd", image: sd, alt: "San Diego coast with palm trees", at: [7, 0] },
	{ id: "swim", image: swim, alt: "People swimming in glittering water", at: [7, 1] },
	{ id: "train", image: train, alt: "Sea through a train window in Japan", at: [1, 4] },
	{
		id: "food",
		image: food,
		alt: "Bowl with banana, blueberries, nuts and seeds",
		at: [0, 4],
	},
	{ id: "varanasi", image: varanasi, alt: "Ghats at Varanasi from the river", at: [3, 4] },
];

interface Cutout {
	id: string;
	image: StaticImageData;
	alt: string;
	x: number;
	y: number;
	width: number;
}

const cutouts: Cutout[] = [
	{ id: "jump", image: jump, alt: "Person leaping off a tower", x: 1372, y: 396, width: 300 },
	{ id: "bjj", image: bjj, alt: "Two people training jiu jitsu", x: 637, y: 690, width: 218 },
	{ id: "guitar", image: guitar, alt: "Acoustic guitar", x: 1540, y: 810, width: 218 },
];

interface PrivatePhoto {
	/** Also the file name in `private/`, which git ignores. */
	id: string;
	alt: string;
	x: number;
	y: number;
	width: number;
	height: number;
	tilt?: number;
	/** Adds the white border of an instant print. */
	print?: boolean;
	/** A torn-off bit of paper, lifted slightly off the board. */
	scrap?: boolean;
}

const privatePhotos: PrivatePhoto[] = [
	{ id: "gym", alt: "Lifting dumbbells at the gym", x: 80, y: 614, width: 220, height: 452 },
	{ id: "pullup", alt: "Pull-ups on an outdoor bar", x: 312, y: 614, width: 220, height: 452 },
	{ id: "laptop", alt: "Working on a laptop outdoors", x: 312, y: 382, width: 220, height: 220 },
	{
		id: "journal",
		alt: "Open journal with instant photos",
		x: 1240,
		y: 1078,
		width: 220,
		height: 220,
	},
	{
		id: "gita",
		alt: "Krishna and Arjuna on the chariot",
		x: 1936,
		y: 150,
		width: 264,
		height: 352,
	},
	{ id: "watch", alt: "Omega Seamaster", x: 770, y: 376, width: 214, height: 214, tilt: 3 },
	{ id: "car", alt: "Range Rover", x: 1217, y: 178, width: 366, height: 184 },
	{ id: "family", alt: "Family", x: 904, y: 636, width: 480, height: 360, tilt: -2.5, print: true },
	{
		id: "partner",
		alt: "The two of us",
		x: 1936,
		y: 960,
		width: 220,
		height: 275,
		tilt: 2.5,
		print: true,
	},
	{
		id: "act",
		alt: "Act like the person you want to become",
		x: 1042,
		y: 18,
		width: 136,
		height: 194,
		tilt: 3,
		scrap: true,
	},
	{
		id: "trust",
		alt: "Trust the process",
		x: 1688,
		y: 650,
		width: 164,
		height: 96,
		tilt: -3,
		scrap: true,
	},
	{
		id: "surround",
		alt: "Surround yourself with people who get it",
		x: 1770,
		y: 1010,
		width: 156,
		height: 156,
		tilt: -4,
		scrap: true,
	},
];

interface Note {
	id: string;
	text: string;
	x: number;
	y: number;
	tilt: number;
	red?: boolean;
	/** Pieces the note belongs to. It drifts with them, and can still be dragged by itself. */
	follows: string[];
}

/** Notes say how two things connect. The goal itself goes on a post-it. */
const notes: Note[] = [
	{
		id: "cities",
		text: "either one. or both?",
		x: 196,
		y: 74,
		tilt: -1,
		red: true,
		follows: ["sf", "nyc"],
	},
	{
		id: "laptop-cities",
		text: "take it\nwith me",
		x: 78,
		y: 432,
		tilt: -5,
		follows: ["laptop", "sf"],
	},
	{ id: "watch", text: "a little reward", x: 1014, y: 452, tilt: 3, follows: ["watch"] },
	{ id: "car-coast", text: "windows down", x: 1488, y: 92, tilt: -3, follows: ["car", "sd"] },
	{
		id: "pullup-bjj",
		text: "so i can\nlast a round",
		x: 554,
		y: 622,
		tilt: -2,
		follows: ["pullup", "bjj"],
	},
	{
		id: "train-varanasi",
		text: "the slow way",
		x: 556,
		y: 1222,
		tilt: -3,
		follows: ["train", "varanasi"],
	},
	{
		id: "varanasi-family",
		text: "bring them along",
		x: 1006,
		y: 1204,
		tilt: -4,
		follows: ["varanasi", "family"],
	},
	{
		id: "gita",
		text: "same time tomorrow",
		x: 1954,
		y: 88,
		tilt: -2,
		red: true,
		follows: ["gita"],
	},
	{
		id: "guitar-partner",
		text: "play along\nwith her",
		x: 1766,
		y: 1296,
		tilt: -3,
		follows: ["guitar", "partner"],
	},
	{
		id: "partner-swim",
		text: "you're\ncoming too",
		x: 1890,
		y: 800,
		tilt: 4,
		follows: ["partner", "swim"],
	},
];

interface PostIt {
	id: string;
	text: string;
	x: number;
	y: number;
	tilt: number;
	/** Picture it is stuck next to, and moves with. */
	on: string;
}

/** The goals in plain words, one beside each picture. */
const postIts: PostIt[] = [
	{
		id: "gita",
		text: "stay disciplined and get more spiritual, a little every day",
		x: 2084,
		y: 482,
		tilt: -3,
		on: "gita",
	},
	{
		id: "cities",
		text: "live in sf or nyc, whichever comes first",
		x: 528,
		y: 196,
		tilt: 3,
		on: "nyc",
	},
	{
		id: "laptop",
		text: "start my own thing and put it out there",
		x: 546,
		y: 338,
		tilt: -3,
		on: "laptop",
	},
	{
		id: "watch",
		text: "get a good watch, one i'll keep for life",
		x: 976,
		y: 524,
		tilt: -2,
		on: "watch",
	},
	{
		id: "car",
		text: "learn to drive, so i can take the wheel myself",
		x: 1038,
		y: 232,
		tilt: -4,
		on: "car",
	},
	{
		id: "jump",
		text: "put myself in uncomfortable situations, on purpose",
		x: 1228,
		y: 402,
		tilt: 3,
		on: "jump",
	},
	{
		id: "sd",
		text: "spend some time by the water in san diego",
		x: 1752,
		y: 72,
		tilt: 4,
		on: "sd",
	},
	{
		id: "swim",
		text: "learn swimming, until the deep end feels easy",
		x: 1592,
		y: 392,
		tilt: -3,
		on: "swim",
	},
	{
		id: "gym",
		text: "get fit and strong, a little more every week",
		x: 14,
		y: 560,
		tilt: -4,
		on: "gym",
	},
	{ id: "bjj", text: "start back bjj and keep showing up", x: 536, y: 862, tilt: 3, on: "bjj" },
	{
		id: "family",
		text: "spend more time with family, all of us together",
		x: 1392,
		y: 764,
		tilt: 3,
		on: "family",
	},
	{
		id: "guitar",
		text: "get back into music, starting with the guitar",
		x: 1728,
		y: 896,
		tilt: -3,
		on: "guitar",
	},
	{
		id: "partner",
		text: "spend more time with manzus, and get closer",
		x: 2100,
		y: 1254,
		tilt: -3,
		on: "partner",
	},
	{
		id: "food",
		text: "eat healthy and vegetarian, no meat or eggs",
		x: 36,
		y: 1268,
		tilt: -3,
		on: "food",
	},
	{
		id: "train",
		text: "travel to one international destination",
		x: 420,
		y: 1280,
		tilt: 2,
		on: "train",
	},
	{
		id: "varanasi",
		text: "visit a holy place in india",
		x: 860,
		y: 1282,
		tilt: -2,
		on: "varanasi",
	},
	{
		id: "journal",
		text: "keep a journal, even if it's just a few lines",
		x: 1160,
		y: 1272,
		tilt: -4,
		on: "journal",
	},
];

/** Pieces that drift along with others, and which ones they follow. */
const follows = new Map<string, string[]>([
	...notes.map((n): [string, string[]] => [`note:${n.id}`, n.follows]),
	...postIts.map((p): [string, string[]] => [`post-it:${p.id}`, [p.on]]),
]);

/** Each end moves with its piece, and the curve stretches between them. */
const arrows: { from: string; to: string; curve: PenCurve }[] = [
	{
		from: "laptop",
		to: "sf",
		curve: [
			[304, 545],
			[240, 570],
			[222, 480],
			[224, 384],
		],
	},
	{
		from: "laptop",
		to: "watch",
		curve: [
			[540, 505],
			[586, 455],
			[702, 455],
			[762, 496],
		],
	},
	{
		from: "car",
		to: "sd",
		curve: [
			[1598, 206],
			[1624, 160],
			[1664, 160],
			[1696, 204],
		],
	},
	{
		from: "pullup",
		to: "bjj",
		curve: [
			[540, 790],
			[577, 735],
			[627, 725],
			[668, 770],
		],
	},
	{
		from: "train",
		to: "varanasi",
		curve: [
			[540, 1180],
			[610, 1130],
			[690, 1225],
			[768, 1172],
		],
	},
	{
		from: "varanasi",
		to: "family",
		curve: [
			[1004, 1200],
			[1092, 1210],
			[1162, 1160],
			[1176, 1074],
		],
	},
	{
		from: "guitar",
		to: "partner",
		curve: [
			[1756, 1200],
			[1786, 1262],
			[1866, 1262],
			[1922, 1204],
		],
	},
	{
		from: "partner",
		to: "swim",
		curve: [
			[2072, 944],
			[2170, 850],
			[2090, 670],
			[1846, 612],
		],
	},
];

const stroke = (seed: number, ...curve: PenCurve) => penStroke(curve, seed, 0.6);

/** Red pen over the top, the way you would mark up your own notes. Moves with what it marks. */
const marks: { id: string; on: string; d: string }[] = [
	{ id: "title-loop", on: "title", d: penLoop([862, 246], [166, 76], 1) },
	{ id: "watch-loop", on: "watch", d: penLoop([874, 484], [54, 56], 2) },
	{ id: "car-loop", on: "car", d: penLoop([1404, 272], [214, 116], 3) },
	{ id: "swim-loop", on: "swim", d: penLoop([1810, 462], [40, 32], 4) },
	// Bracket over the two cities.
	{ id: "sf-bracket", on: "sf", d: stroke(1, [84, 142], [78, 112], [100, 118], [180, 116]) },
	{ id: "nyc-bracket", on: "nyc", d: stroke(2, [440, 116], [520, 118], [538, 112], [530, 142]) },
	{
		id: "river-star",
		on: "varanasi",
		d:
			stroke(6, [1016, 1088], [1016, 1098], [1016, 1112], [1016, 1122]) +
			stroke(7, [1002, 1096], [1010, 1101], [1022, 1109], [1030, 1114]) +
			stroke(8, [1030, 1096], [1022, 1101], [1010, 1109], [1002, 1114]),
	},
];

/** The point halfway along a drawn stroke, where its delete button goes. */
function middleOf(d: string): Point {
	const points = d.slice(1).split(/[ML]/);
	const [x = 0, y = 0] = (points[Math.floor(points.length / 2)] ?? "").split(" ").map(Number);
	return { x, y };
}

const highlight = penStroke(
	[
		[1016, 470],
		[1070, 474],
		[1140, 478],
		[1212, 484],
	],
	3,
);

const PREFIX = "board-one:";

/** Works out where everything sits after dragging. */
function placeWith(moves: Moves) {
	const order = Object.keys(moves);
	const own = (id: string): Point => moves[PREFIX + id] ?? { x: 0, y: 0 };
	const offset = (id: string): Point => {
		const followed = follows.get(id)?.map(own);
		if (!followed) return own(id);
		const drift = (axis: "x" | "y") =>
			followed.reduce((sum, p) => sum + p[axis], 0) / followed.length;
		return { x: own(id).x + drift("x"), y: own(id).y + drift("y") };
	};
	return {
		offset,
		/** Position styles for a piece. The last one moved sits on top. */
		piece(id: string, x: number, y: number, tilt = 0): CSSProperties {
			const moved = offset(id);
			const rank = order.indexOf(PREFIX + id);
			return {
				left: x,
				top: y,
				transform: `translate(${moved.x}px, ${moved.y}px) rotate(${tilt}deg)`,
				...(rank >= 0 && { zIndex: 21 + rank }),
			};
		},
	};
}

const shift = ([x, y]: PenPoint, by: Point): PenPoint => [x + by.x, y + by.y];

function PrivateImage({ id, alt, width, height }: PrivatePhoto) {
	const [failed, setFailed] = useState(false);
	if (failed) {
		return (
			<div
				className="flex items-center justify-center bg-[#e4e0d8] text-3xl"
				style={{ width, height }}
			>
				{alt}
			</div>
		);
	}
	return (
		// biome-ignore lint/performance/noImgElement: served from a private local route
		<img
			src={`/lab/references/photos/${id}`}
			alt={alt}
			width={width}
			height={height}
			draggable={false}
			onError={() => setFailed(true)}
			className="block max-w-none object-cover"
			style={{ width, height }}
		/>
	);
}

export function VisionBoard() {
	const { offset, piece } = placeWith(useMoves());
	const { hidden } = useNotes();
	const selected = useSelected();

	const lines = [
		...arrows.map(({ from, to, curve: [a, b, c, d] }, i) => {
			const start = offset(from);
			const end = offset(to);
			const curve: PenCurve = [shift(a, start), shift(b, start), shift(c, end), shift(d, end)];
			return {
				id: `${PREFIX}${from}-${to}`,
				label: `Arrow from ${from} to ${to}`,
				d: penArrow(curve, i + 1),
				at: { x: 0, y: 0 },
				color: INK,
			};
		}),
		...marks.map(({ id, on, d }) => ({
			id: `${PREFIX}mark:${id}`,
			label: `Red pen mark, ${id.replace("-", " ")}`,
			d,
			at: offset(on),
			color: RED,
		})),
	].filter(({ id }) => !hidden.includes(id));
	const chosen = lines.find(({ id }) => id === selected);

	return (
		<div
			data-board
			className={`${pen.className} relative isolate overflow-hidden`}
			style={{ height: BOARD_HEIGHT, background: PAPER, color: INK }}
		>
			<Movable
				id={`${PREFIX}title`}
				label="2027"
				className="select-none text-[190px] leading-none"
				style={piece("title", 720, 135, -3)}
			>
				2027
			</Movable>
			{photos.map(({ id, image, alt, at }) => {
				const { left, top } = cell(...at);
				return (
					<Movable
						key={id}
						id={PREFIX + id}
						label={alt}
						className="z-10"
						style={piece(id, left, top)}
					>
						<Image
							src={image}
							alt={alt}
							width={CELL}
							height={CELL}
							draggable={false}
							className="block max-w-none"
						/>
					</Movable>
				);
			})}
			{privatePhotos.map((photo) => (
				<Movable
					key={photo.id}
					id={PREFIX + photo.id}
					label={photo.alt}
					className={`z-10 ${photo.print ? "bg-white p-3 pb-10 shadow-sm" : photo.scrap ? "shadow-sm" : ""}`}
					style={piece(photo.id, photo.x, photo.y, photo.tilt)}
				>
					<PrivateImage {...photo} />
				</Movable>
			))}
			{cutouts.map(({ id, image, alt, x, y, width }) => (
				<Movable key={id} id={PREFIX + id} label={alt} className="z-20" style={piece(id, x, y)}>
					<Image
						src={image}
						alt={alt}
						width={width}
						height={Math.round((width * image.height) / image.width)}
						draggable={false}
						className="block max-w-none"
					/>
				</Movable>
			))}
			{postIts.map(({ id, text, x, y, tilt }) => (
				<Movable
					key={id}
					id={`${PREFIX}post-it:${id}`}
					className="shadow-sm"
					style={{
						...piece(`post-it:${id}`, x, y, tilt),
						zIndex: 99,
						width: 148,
						padding: "10px 8px 10px 11px",
						backgroundColor: POST_IT,
					}}
				>
					<EditableText
						id={`${PREFIX}post-it:${id}`}
						text={text}
						label="Post-it"
						className="min-h-6 text-[27px] leading-[0.8]"
						style={{ whiteSpace: "pre-wrap" }}
					/>
				</Movable>
			))}
			{/* biome-ignore lint/a11y/noSvgWithoutTitle: a title would show as a tooltip on every arrow */}
			<svg
				viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
				className="pointer-events-none absolute inset-0 z-100 size-full"
				fill="none"
				stroke={INK}
				strokeWidth={3}
				strokeLinecap="round"
				strokeLinejoin="round"
			>
				<path
					d={highlight}
					transform={`translate(${offset("note:watch").x} ${offset("note:watch").y})`}
					stroke={HIGHLIGHT}
					strokeWidth={30}
					strokeLinecap="butt"
				/>
				{lines.map(({ id, label, d, at, color }) => (
					<g key={id} transform={`translate(${at.x} ${at.y})`}>
						<StrokeTarget id={id} label={label} selected={id === selected} d={d} />
						<path d={d} stroke={color} />
					</g>
				))}
			</svg>
			{chosen && (
				<DeleteButton
					id={chosen.id}
					className="absolute top-0 left-0 z-102 origin-top-left font-sans"
					style={{
						color: INK,
						backgroundColor: BOARD_COLORS.paper,
						transform: `translate(${chosen.at.x + middleOf(chosen.d).x}px, ${chosen.at.y + middleOf(chosen.d).y}px) scale(var(--label-scale, 1)) translate(-50%, -50%)`,
					}}
				/>
			)}
			{notes.map(({ id, text, x, y, tilt, red }) => (
				<Movable
					key={id}
					id={`${PREFIX}note:${id}`}
					style={{ ...piece(`note:${id}`, x, y, tilt), zIndex: 101 }}
				>
					<EditableText
						id={PREFIX + id}
						text={text}
						label="Board note"
						className="min-w-10 text-[40px] leading-[0.85]"
						style={{ color: red ? RED : INK }}
					/>
				</Movable>
			))}
		</div>
	);
}
