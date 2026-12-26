/**
 * Draws all of Vyre's frames, ready for the pack script:
 *
 *   bun tools/heroes/vyre/draw.ts <folder>
 *   bun tools/heroes/pack.ts <folder> src/game/heroes/vyre/vyre
 *
 * The body is a puppet (see ../puppet.ts), the heads are drawn by hand in heads.ts. He is drawn from
 * the front, the side and behind; views to the left are the right ones mirrored.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { type Color, Picture } from "../../picture";
import { savePng } from "../../png";
import { mix, type Paint, Puppet, type Ramp, SIZE, type Spot } from "../puppet";
import { HEADS } from "./heads";

const color = (hex: string): Color => {
	const value = Number.parseInt(hex, 16);
	return [value >> 16, (value >> 8) & 255, value & 255];
};
const ramp = (hexes: string) => hexes.split(" ").map(color) as unknown as Ramp;

const OUTLINE = color("080a20");
const AZURE = ramp("103070 1e63c8 2f8fef 4aa6fa 7fcbff");
const LINING = ramp("0e1f55 163c8e 1e55b4 2a68cc 3a7be0");
const GOLD = ramp("6b4216 b5822a e8b63a f6cf5c fff0a8");
const NAVY = ramp("0b0e2c 18204e 26336f 354789 4a62a6");
const SHOE = ramp("0b0e2c 1a2356 26336f 354789 4a62a6");
const SOLE = ramp("55658c a9b8d4 e6edf8 f8fbff ffffff");
const SKIN = ramp("8c3f2c d07a54 f0a578 fcc798 ffdcb4");

const HEAD_COLORS: Record<string, Color> = {
	"#": OUTLINE,
	a: color("0f1238"),
	b: color("1b2358"),
	c: color("2a3a78"),
	d: color("3c559c"),
	e: color("5f83c8"),
	r: color("2f3862"),
	s: color("434e7c"),
	S: color("fcc798"),
	t: color("f3aa7c"),
	u: color("e08e63"),
	v: color("c86a48"),
	w: color("a34a32"),
	k: color("141a44"),
	W: color("f4fbff"),
	B: color("2f7fe0"),
};

const VIEWS = { s: 0, se: 45, e: 90, ne: 135, n: 180 } as const;
type View = keyof typeof VIEWS;

/** One pose. Sides are his egg arm's side and the other one. */
interface Pose {
	/** Height of the hips, how far they are in front of the feet, and how far he leans, in degrees. */
	hips: number;
	ahead?: number;
	lean?: number;
	/** Where the ankles are: to that side, to the front, up. */
	feet: { egg: Spot; free: Spot };
	/** Elbows and wrists, from the ground up and before leaning, or in place if `reaches`. */
	arms: { egg: [Spot, Spot]; free: [Spot, Spot] };
	reaches?: boolean;
	/** How far the jacket is thrown open, 0 to 1. */
	open?: number;
	/** Pixels the tail of the jacket trails behind. */
	trails?: number;
	head?: Spot;
}

/** Where the foot of the egg is, from the point between his feet. */
interface Held {
	x: number;
	y: number;
	behind?: boolean;
}

const HEM = 15.5;
const SHOULDERS = 36;
/** The jacket from hem to collar: height, half its width, half its depth. */
const JACKET = [
	[HEM, 10, 8],
	[19, 9.6, 7.6],
	[25, 8.8, 6.9],
	[31, 9.2, 6.9],
	[35, 8.8, 6],
	[37.5, 6.4, 4.8],
	[38.6, 4.2, 4],
];
const BUTTONS = [34.6, 30.6, 26.6, 22.6, 18.9];

const between = (table: number[][], at: number): [number, number] => {
	const next = Math.max(1, table.findIndex(([height]) => height >= at) || 1);
	const [a, b] = [table[next - 1], table[next]];
	const part = (at - a[0]) / (b[0] - a[0]);
	return [a[1] + (b[1] - a[1]) * part, a[2] + (b[2] - a[2]) * part];
};

function draw(view: View, pose: Pose): { picture: Picture; held: Held } {
	const puppet = new Puppet(VIEWS[view]);
	// From behind, his other arm is the one you see: the egg must stay in sight.
	const eggSide = view === "ne" || view === "n" ? -1 : 1;
	const onSide = ([left, front, up]: Spot, side: number): Spot => [left * side, front, up];
	const { hips, ahead = 0, lean = 0, open = 0, trails = 0 } = pose;
	const bend = (lean / 180) * Math.PI;
	const sink = hips - 20;
	/** From standing upright to where the hips and the lean put it. */
	const leaned = ([left, front, up]: Spot): Spot => {
		const over = up - 20;
		return [
			left,
			ahead + front * Math.cos(bend) + over * Math.sin(bend),
			20 + sink + over * Math.cos(bend) - front * Math.sin(bend),
		];
	};

	for (const side of ["egg", "free"] as const) {
		const way = side === "egg" ? eggSide : -eggSide;
		leg(puppet, [4.4 * way, ahead, hips], onSide(pose.feet[side], way));
	}
	jacket(puppet, leaned, bend, open, trails);
	for (const side of ["egg", "free"] as const) {
		const way = side === "egg" ? eggSide : -eggSide;
		const [elbow, wrist] = pose.arms[side].map((spot) => {
			const there = onSide(spot, way);
			return pose.reaches ? there : leaned(there);
		});
		arm(puppet, leaned([8.6 * way, 0, SHOULDERS - 1.5]), elbow, wrist);
	}
	puppet.next().limb(
		leaned([0, 0.4, 37]),
		leaned([0, 0.8, 41]),
		() => 3.4,
		() => ({ ramp: SKIN, darker: 1 }),
	);
	collar(puppet, leaned);

	const [headLeft, headFront, headUp] = pose.head ?? [0, 0, 0];
	puppet.stamp(leaned([headLeft, 1.2 + headFront, 41 + headUp]), (picture, x, y) => {
		const { neck, rows } = HEADS[view];
		rows.forEach((row, down) => {
			[...row].forEach((key, across) => {
				const paint = HEAD_COLORS[key];
				if (paint) picture.set(x + across - Math.ceil(neck[0]), y + down - neck[1], paint);
			});
		});
	});

	const [elbow, wrist] = pose.arms.egg.map((spot) => {
		const there = onSide(spot, eggSide);
		return pose.reaches ? there : leaned(there);
	});
	const [left, front, up] = mix(elbow, wrist, 1);
	// From behind he holds it out to the side, or his back would hide it.
	const out = view === "n" ? eggSide * 5 : 0;
	const { x, y } = puppet.place([left + out, front, up - 4.5]);
	const held: Held = { x: Math.round(x) - 48, y: Math.round(y) - 80 };
	if (eggSide < 0) held.behind = true;
	return { picture: puppet.paint(OUTLINE), held };
}

function leg(puppet: Puppet, hip: Spot, foot: Spot): void {
	const [thigh, shin] = [10, 9.6];
	const down: Spot = [foot[0] - hip[0], foot[1] - hip[1], foot[2] - hip[2]];
	const far = Math.min(thigh + shin - 0.1, Math.hypot(...down));
	const along = (thigh ** 2 - shin ** 2 + far ** 2) / (2 * far);
	const out = Math.sqrt(Math.max(0, thigh ** 2 - along ** 2));
	const size = Math.hypot(...down);
	const way = down.map((value) => value / size) as unknown as Spot;
	// Knees bend to the front, square to the line from hip to foot.
	const front = [0 - way[0] * way[1], 1 - way[1] ** 2, 0 - way[2] * way[1]];
	const norm = Math.hypot(...front) || 1;
	const knee = hip.map(
		(value, i) => value + way[i] * along + (front[i] / norm) * out,
	) as unknown as Spot;
	const cloth =
		(from: number) =>
		(part: number, round: number): Paint => ({
			ramp: NAVY,
			under: 12 * Math.max(0, 1 - Math.max(0, from + part - 0.3)),
			darker: from + part > 1.55 || Math.sin((from + part) * 9 + round * 6) > 0.86 ? 1 : 0,
		});
	puppet.next().limb(hip, knee, (part) => 5.6 - part * 0.4, cloth(0));
	// Loose down to the ankle, then gathered.
	puppet.limb(knee, foot, (part) => (part > 0.86 ? 3 : 5.2 - part * 0.5), cloth(1));
	const [left, ahead, up] = foot;
	const point = Math.sign(left) * 0.28;
	puppet.next().ball(
		[left + point * 6, ahead + 2.4, up - 0.6],
		[3.2, 5.6, 2.9],
		([, , high]) => ({
			ramp: high < 0.22 ? SOLE : SHOE,
		}),
		point,
	);
}

function jacket(
	puppet: Puppet,
	leaned: (spot: Spot) => Spot,
	bend: number,
	open: number,
	trails: number,
): void {
	puppet.next();
	const gap = open * 0.95;
	for (let up = HEM; up < 38.6; up += 0.25) {
		const [wide, deep] = between(JACKET, up);
		const [wideAbove, deepAbove] = between(JACKET, Math.min(38.6, up + 0.3));
		const slope = (wide - wideAbove + deep - deepAbove) / 0.6;
		const tail = trails * Math.max(0, (24 - up) / 9);
		for (let i = 0; i < 260; i++) {
			const round = (i / 260) * Math.PI * 2;
			const [sin, cos] = [Math.sin(round), Math.cos(round)];
			const spot = leaned([sin * wide, cos * deep - tail, up]);
			const normal: Spot = [
				sin,
				cos * Math.cos(bend) + slope * 0.4 * Math.sin(bend),
				slope * 0.4 - cos * Math.sin(bend),
			];
			const size = Math.hypot(...normal);
			const isInside = cos > 0 && Math.abs(round > Math.PI ? round - Math.PI * 2 : round) < gap;
			puppet.dot(
				spot,
				normal.map((value) => value / size) as unknown as Spot,
				cloth(sin * wide, cos, up, isInside),
			);
		}
	}
	if (open <= 0) return;
	// Both fronts thrown wide, gold along the edge, the lining showing.
	for (const side of [-1, 1]) {
		puppet.next();
		for (let up = HEM - 1; up < 36; up += 0.25) {
			const [wide, deep] = between(JACKET, Math.max(HEM, up));
			const reach = open * (5 + (36 - up) * 0.42);
			for (let out = 0; out <= reach; out += 0.25) {
				const part = out / reach;
				const flap: Spot = [
					side * (Math.sin(gap) * wide + out * 0.92),
					Math.cos(gap) * deep + out * 0.25 - part * part * 2,
					up + part * open * 2.4,
				];
				const isEdge = out > reach - 1.3 || up < HEM + 0.4;
				puppet.dot(leaned(flap), [side * -0.35, 0.8, 0.45], {
					ramp: isEdge ? GOLD : LINING,
					darker: Math.sin(out * 1.1 + up * 0.25) > 0.75 ? 1 : 0,
				});
			}
		}
	}
}

/** What the jacket shows at this place: `left` of the middle, `front` 1 at the front, height `up`. */
function cloth(left: number, front: number, up: number, isInside: boolean): Paint {
	if (isInside) return { ramp: NAVY };
	if (up < HEM + 1.3) return { ramp: GOLD };
	if (front > 0 && BUTTONS.some((height) => Math.abs(up - height) < 0.62)) {
		if (Math.abs(left) < 2.3) return { ramp: GOLD, tone: 3 };
	}
	if (front > 0 && Math.abs(left) < 0.55) return { ramp: AZURE, darker: 2 };
	// Pulled in a little at the waist, with folds running down from it.
	const isFold = up < 24 && Math.sin(left * 1.15 + 1.2) > 0.86;
	return {
		ramp: AZURE,
		darker: isFold || Math.abs(up - 24.4 - Math.abs(left) * 0.12) < 0.45 ? 1 : 0,
	};
}

function collar(puppet: Puppet, leaned: (spot: Spot) => Spot): void {
	puppet.next();
	for (let up = 37.6; up < 40.4; up += 0.2) {
		for (let i = 0; i < 160; i++) {
			const round = (i / 160) * Math.PI * 2;
			const [sin, cos] = [Math.sin(round), Math.cos(round)];
			if (cos > 0.965) continue;
			const isRim = up > 39.6;
			puppet.dot(leaned([sin * 4.7, 0.4 + cos * 4.4, up]), [sin, cos, 0.2], {
				ramp: isRim ? GOLD : AZURE,
			});
		}
	}
}

function arm(puppet: Puppet, shoulder: Spot, elbow: Spot, wrist: Spot): void {
	puppet.next().limb(
		shoulder,
		elbow,
		(part) => 4.1 - part * 0.3,
		(part) => ({
			ramp: AZURE,
			darker: part > 0.82 ? 1 : 0,
		}),
	);
	puppet.limb(
		elbow,
		mix(elbow, wrist, 0.72),
		() => 3.8,
		(part) => ({
			ramp: AZURE,
			darker: Math.abs(part - 0.32) < 0.1 ? 1 : 0,
		}),
	);
	puppet.next().limb(
		mix(elbow, wrist, 0.76),
		mix(elbow, wrist, 0.98),
		() => 3.75,
		() => ({ ramp: GOLD }),
	);
	puppet.next().ball(mix(elbow, wrist, 1.5), [2.7, 2.7, 2.5], () => ({ ramp: SKIN }));
}

/** The egg lies in the crook of this arm in every pose but one. */
const CRADLE: [Spot, Spot] = [
	[11.5, 1, 26.5],
	[7.5, 9.5, 27],
];
const HANGS: [Spot, Spot] = [
	[12, -1.5, 26.5],
	[11.5, 1.5, 18.5],
];
const STAND: Pose = {
	hips: 19.2,
	feet: { egg: [7.4, 2, 3.4], free: [7.4, -2.5, 3.4] },
	arms: { egg: CRADLE, free: HANGS },
};

function walk(frame: number): Pose {
	const phase = (frame / 8) * Math.PI * 2;
	const step = (offset: number): Spot => {
		const front = Math.cos(phase + offset) * 10.5;
		const lift = Math.max(0, -Math.sin(phase + offset)) * 5;
		return [3.9, front - 0.5, 3.4 + lift];
	};
	const swing = Math.cos(phase);
	return {
		hips: 19.4 - Math.abs(Math.cos(phase)) * 1.2,
		lean: 5,
		trails: 1.2 + Math.sin(phase * 2) * 0.5,
		feet: { egg: step(Math.PI), free: step(0) },
		arms: {
			egg: CRADLE,
			free: [
				[12, -1.5 - swing * 4, 27],
				[11, 0.5 - swing * 8.5, 19.5 + Math.abs(swing) * 1.6],
			],
		},
	};
}

const BRACED = { egg: [7, 5.5, 3.4], free: [8, -6, 3.4] } satisfies Pose["feet"];
const cast = (
	hips: number,
	lean: number,
	free: [Spot, Spot],
	open: number,
	trails: number,
): Pose => ({
	hips,
	lean,
	open,
	trails,
	feet: BRACED,
	arms: { egg: CRADLE, free },
});
const CAST: Pose[] = [
	// Hand on the front of the coat, a deeper crouch, then thrown wide.
	cast(
		17.6,
		8,
		[
			[12, 2, 27],
			[5.5, 8.5, 28],
		],
		0,
		0,
	),
	cast(
		16.8,
		10,
		[
			[12, 2, 26.5],
			[5, 8.5, 27],
		],
		0,
		0,
	),
	cast(
		16.6,
		-4,
		[
			[14.5, 1, 32],
			[21, 4, 35],
		],
		1,
		2.5,
	),
	cast(
		17,
		-2,
		[
			[14.5, 1, 31],
			[20.5, 3.5, 33],
		],
		0.8,
		3.5,
	),
	cast(
		18.4,
		3,
		[
			[13, 0.5, 27],
			[15, 4, 21.5],
		],
		0.25,
		1.5,
	),
];

const KNEELING = { egg: [5.5, 7.5, 3.4], free: [5, -11, 3] } satisfies Pose["feet"];
const PLANT: Pose[] = [
	{
		hips: 14.5,
		lean: 30,
		reaches: true,
		feet: { egg: [6, 6, 3.4], free: [6, -7, 3.4] },
		arms: {
			egg: [
				[9.5, 11, 21],
				[5, 16.5, 14],
			],
			free: [
				[9.5, 11, 21],
				[5, 16.5, 14],
			],
		},
	},
	{
		hips: 10.5,
		lean: 40,
		reaches: true,
		feet: KNEELING,
		arms: {
			egg: [
				[9, 15, 13],
				[4.5, 18.5, 5.5],
			],
			free: [
				[9, 15, 13],
				[4.5, 18.5, 5.5],
			],
		},
	},
	{
		hips: 10.5,
		lean: 37,
		reaches: true,
		feet: KNEELING,
		arms: {
			egg: [
				[9, 14.5, 13.5],
				[4.5, 18.5, 5.5],
			],
			free: [
				[9, 14.5, 13.5],
				[4.5, 18.5, 5.5],
			],
		},
		head: [0, 0, 0.6],
	},
];
const DASH: Pose = {
	hips: 16.5,
	lean: 26,
	trails: 5,
	feet: { egg: [4, 11, 4], free: [4, -13, 6] },
	arms: {
		egg: CRADLE,
		free: [
			[12.5, -7, 29],
			[12, -12, 21],
		],
	},
};

const [folder] = process.argv.slice(2);
if (!folder) throw new Error("Usage: bun tools/heroes/vyre/draw.ts <folder>");
mkdirSync(folder, { recursive: true });
const eggs: Record<string, Held> = {};

function flipped(picture: Picture): Picture {
	const copy = new Picture(SIZE, SIZE);
	for (let y = 0; y < SIZE; y++) {
		for (let x = 0; x < SIZE; x++) {
			const pixel = picture.get(x, y);
			// The feet are on pixel 48, so that is the column that stays where it is.
			if (pixel) copy.set(SIZE - x, y, pixel);
		}
	}
	return copy;
}

function save(name: string, view: View, pose: Pose, mirrored?: string): void {
	const { picture, held } = draw(view, pose);
	savePng(`${folder}/${name}.png`, picture);
	eggs[name] = held;
	if (!mirrored) return;
	savePng(`${folder}/${mirrored}.png`, flipped(picture));
	eggs[mirrored] = { ...held, x: -held.x };
}

const MIRRORS: Partial<Record<View, string>> = { se: "sw", e: "w", ne: "nw" };
for (const view of Object.keys(VIEWS) as View[]) {
	const mirror = MIRRORS[view];
	save(`stand_${view}_00`, view, STAND, mirror && `stand_${mirror}_00`);
}
for (const view of ["se", "ne"] as const) {
	const strip = (pose: string, frames: Pose[]) =>
		frames.forEach((frame, i) => {
			save(`${pose}_${view}_${String(i).padStart(2, "0")}`, view, frame);
		});
	strip(
		"walk",
		Array.from({ length: 8 }, (_, i) => walk(i)),
	);
	strip("cast", CAST);
	strip("plant", PLANT);
	strip("dash", [DASH]);
}
writeFileSync(`${folder}/held.json`, `${JSON.stringify(eggs, null, "\t")}\n`);
