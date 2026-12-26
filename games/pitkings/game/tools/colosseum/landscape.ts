/** Everything beyond the walls: sky, clouds, the skyline of old Rome, fields and trees. */
import { ACROSS, DOWN } from "../../src/game/render/view";
import { type Color, clamp, hash, noise, type Picture, type RampName, shade } from "../picture";

/** Rows above the platform's centre. */
export const HORIZON = -304;

interface Place {
	picture: Picture;
	/** The platform's centre. */
	centreX: number;
	centreY: number;
}

const CLOUDS = [
	{ x: -470, y: -372, size: 60 },
	{ x: -215, y: -402, size: 74 },
	{ x: 95, y: -352, size: 52 },
	{ x: 330, y: -388, size: 82 },
	{ x: 560, y: -345, size: 46 },
].map((cloud, index) => ({
	...cloud,
	puffs: Array.from({ length: 9 }, (_, i) => {
		const along = (i / 8) * 2 - 1;
		const swell = 1 - along * along;
		return {
			x: cloud.x + along * cloud.size + (hash(i, index, 11) - 0.5) * 10,
			y: cloud.y - swell * cloud.size * 0.16,
			radius: cloud.size * (0.1 + swell * 0.17 + hash(i, index, 12) * 0.06),
		};
	}),
}));

function skyColor(dx: number, dy: number, x: number, y: number): Color {
	for (const { y: base, size, puffs } of CLOUDS) {
		if (dy > base + size * 0.08) continue;
		let depth = 0;
		for (const puff of puffs) {
			const outward = Math.hypot(dx - puff.x, (dy - puff.y) * 1.15) / puff.radius;
			// Lit from the upper left.
			const lit = (puff.x - dx + (puff.y - dy) * 1.6) / puff.radius;
			if (outward < 1) depth = Math.max(depth, 2.2 + lit * 0.9);
		}
		if (depth > 0) return shade("cloud", clamp(depth, 0, 3), x, y, 0.5);
	}
	return shade("sky", 6.4 + (dy - HORIZON) / 22, x, y, 0.9);
}

function fieldColor(dx: number, dy: number, x: number, y: number): Color {
	const across = dx / ACROSS;
	const away = -dy / DOWN;
	const fine = hash(x >> 1, y, 14);
	const coarse = noise(across * 0.42 + 50, away * 0.42 + 50, 13);
	const detail = noise(across * 1.9 + 50, away * 1.9 + 50, 17);
	const green = coarse * 0.7 + detail * 0.3 + (fine - 0.5) * 0.1;
	const distance = clamp((dy - HORIZON) / 140, 0, 1);
	// A cart track winds off to the right.
	const track = Math.abs(dx - 455 - Math.sin(dy / 60) * 34 - dy * 0.12) + (detail - 0.5) * 5;
	if (track < 6 + distance * 5) return shade("field", 4.4 - (fine > 0.86 ? 1 : 0), x, y);
	const light = 1.6 + detail * 1.6 + (fine > 0.9 ? 0.9 : 0) + (1 - distance) * 1.6;
	return shade(green > 0.46 ? "meadow" : "field", light, x, y);
}

/** Buildings on the horizon fade toward the colour of the sky. */
const hazy = ([red, green, blue]: Color, amount: number): Color => [
	Math.round(red + (196 - red) * amount),
	Math.round(green + (214 - green) * amount),
	Math.round(blue + (222 - blue) * amount),
];

function house(
	place: Place,
	dx: number,
	base: number,
	width: number,
	height: number,
	haze: number,
) {
	const { picture, centreX, centreY } = place;
	const left = centreX + dx;
	const top = centreY + base - height;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const isRoof = y < Math.max(3, height * 0.32);
			const eaves = Math.floor(height * 0.32) - y;
			if (isRoof && (x < eaves * 0.7 || x > width - 1 - eaves * 0.7)) continue;
			const side = x > width * 0.62 ? -1.4 : 0;
			const isWindow = !isRoof && x % 5 === 2 && y % 6 === 4;
			const paint: Color = isRoof
				? shade("tile", 3.4 + side - ((x + y) % 3 === 0 ? 0.8 : 0), x, y)
				: shade("plaster", isWindow ? 0.6 : 4 + side, x, y);
			picture.set(left + x, top + y, hazy(paint, haze));
		}
	}
}

function dome(
	{ picture, centreX, centreY }: Place,
	dx: number,
	base: number,
	radius: number,
	haze: number,
) {
	const middle = centreX + dx;
	const paint = (x: number, y: number, ramp: RampName, level: number) =>
		picture.set(middle + x, centreY + base - y, hazy(shade(ramp, level, x, y), haze));
	const drum = Math.round(radius * 0.75);
	for (let x = -radius; x <= radius; x++) {
		const light = 4.2 - (x / radius + 0.4) * 1.8;
		for (let y = 0; y < drum; y++) {
			const isWindow = y > 2 && y < drum - 2 && ((x + 60) % 6 === 2 || (x + 60) % 6 === 3);
			paint(x, y, "plaster", isWindow ? 1 : light);
		}
		const curve = Math.sqrt(Math.max(0, 1 - (x / (radius + 0.5)) ** 2)) * radius * 1.12;
		for (let y = 0; y < curve; y++) {
			const rib = (Math.round((x / Math.max(1, curve)) * 9) & 1) * 0.7;
			paint(x, drum + y, "haze", 3 - (x / radius + 0.5) * 1.8 - rib);
		}
	}
	const top = drum + Math.round(radius * 1.12);
	for (let y = 0; y < radius * 0.45; y++) {
		for (let x = -2; x <= 2; x++) paint(x, top + y, "plaster", 4 - x * 0.7);
	}
	for (let y = 0; y < 5; y++) paint(0, top + Math.round(radius * 0.45) + y, "plaster", 1);
}

function belfry(
	place: Place,
	dx: number,
	base: number,
	width: number,
	height: number,
	haze: number,
) {
	const { picture, centreX, centreY } = place;
	for (let y = 0; y < height + width; y++) {
		const narrow = Math.max(0, (y - height) * 0.5);
		for (let x = Math.ceil(narrow); x < width - narrow; x++) {
			const isRoof = y >= height;
			const isOpening = !isRoof && y % 11 > 5 && y % 11 < 10 && x > 1 && x < width - 2 && y > 8;
			const side = x > width * 0.55 ? -1.5 : 0;
			const paint = isRoof
				? shade("tile", 3 + side, x, y)
				: shade("plaster", isOpening ? 0.5 : (y % 11 === 0 ? 5 : 4) + side, x, y);
			picture.set(centreX + dx + x, centreY + base - y, hazy(paint, haze));
		}
	}
}

/** Leaves in clumps, lit from the upper left. */
function leaves(
	{ picture, centreX, centreY }: Place,
	dx: number,
	dy: number,
	radiusX: number,
	radiusY: number,
	seed: number,
) {
	for (let y = -radiusY - 2; y <= radiusY + 2; y++) {
		for (let x = -radiusX - 2; x <= radiusX + 2; x++) {
			const ragged = (hash((x + 200) >> 1, (y + 200) >> 1, seed) - 0.5) * 0.28;
			const outward = Math.hypot(x / radiusX, y / radiusY) + ragged;
			if (outward > 1) continue;
			const lit = -(x / radiusX) * 0.9 - (y / radiusY) * 1.5;
			const clump = noise((x + 200) / 3.4, (y + 200) / 2.6, seed) * 2.2;
			const level = outward > 0.9 ? 0 : 0.7 + lit + clump * 0.9;
			picture.set(centreX + dx + x, centreY + dy + y, shade("grass", clamp(level, 0, 3.6), x, y));
		}
	}
}

function umbrellaPine(place: Place, dx: number, dy: number, size: number, seed: number) {
	const { picture, centreX, centreY } = place;
	for (let y = 0; y < size * 1.15; y++) {
		const lean = Math.round(Math.sin(y / size) * size * 0.12);
		for (let x = 0; x < Math.max(2, size / 9); x++) {
			picture.set(centreX + dx + lean + x, centreY + dy - y, shade("brown", x === 0 ? 3 : 1, x, y));
		}
	}
	const top = dy - Math.round(size * 1.25);
	leaves(
		place,
		dx - Math.round(size * 0.45),
		top + 3,
		Math.round(size * 0.5),
		Math.round(size * 0.2),
		seed,
	);
	leaves(
		place,
		dx + Math.round(size * 0.55),
		top + 2,
		Math.round(size * 0.52),
		Math.round(size * 0.2),
		seed + 1,
	);
	leaves(
		place,
		dx,
		top - Math.round(size * 0.1),
		Math.round(size * 0.72),
		Math.round(size * 0.27),
		seed + 2,
	);
}

function cypress(place: Place, dx: number, dy: number, size: number, seed: number) {
	place.picture.rect(place.centreX + dx - 1, place.centreY + dy - 4, 2, 5, shade("brown", 1, 0, 0));
	for (let i = 0; i < 5; i++) {
		const width = Math.round(size * [0.17, 0.18, 0.16, 0.12, 0.07][i]);
		leaves(
			place,
			dx,
			dy - 4 - Math.round(size * (0.14 + i * 0.19)),
			width,
			Math.round(size * 0.17),
			seed + i,
		);
	}
}

export function paintLandscape(place: Place): void {
	const { picture, centreX, centreY } = place;
	for (let y = 0; y < picture.height; y++) {
		for (let x = 0; x < picture.width; x++) {
			const dx = x - centreX;
			const dy = y - centreY;
			const hills = noise(dx / 90 + 20, 0, 15) * 20 + noise(dx / 30, 0, 16) * 5 - 4;
			let paint: Color;
			if (dy > HORIZON) paint = fieldColor(dx, dy, x, y);
			else if (dy > HORIZON - hills) paint = shade("haze", 1.2 + (HORIZON - dy) / 9, x, y);
			else paint = skyColor(dx, dy, x, y);
			picture.set(x, y, paint);
		}
	}
	// The city, furthest first.
	dome(place, 208, HORIZON - 4, 15, 0.45);
	dome(place, -470, HORIZON - 2, 13, 0.45);
	for (let i = 0; i < 74; i++) {
		const dx = -636 + i * 17.4 + hash(i, 17) * 9;
		const height = 7 + Math.round(hash(i, 18) * 9);
		house(
			place,
			Math.round(dx),
			HORIZON + 1 + Math.round(hash(i, 19) * 3),
			10 + Math.round(hash(i, 20) * 10),
			height,
			0.38,
		);
	}
	belfry(place, 128, HORIZON + 2, 9, 30, 0.3);
	belfry(place, 286, HORIZON + 3, 11, 38, 0.24);
	dome(place, 372, HORIZON + 4, 20, 0.24);
	belfry(place, 404, HORIZON + 5, 9, 32, 0.24);
	belfry(place, -425, HORIZON + 4, 10, 36, 0.26);
	for (let i = 0; i < 30; i++) {
		const dx = i % 2 ? 352 + hash(i, 21) * 280 : -632 + hash(i, 21) * 270;
		const near = hash(i, 22);
		const base = HORIZON + 10 + Math.round(near * 26);
		house(
			place,
			Math.round(dx),
			base,
			14 + Math.round(near * 14),
			11 + Math.round(near * 9),
			0.22 - near * 0.16,
		);
	}
	// Trees between the city and the ruin, back to front.
	const trees: [dx: number, dy: number, size: number, isPine: boolean][] = [
		[96, -292, 24, true],
		[160, -290, 30, false],
		[172, -288, 26, false],
		[246, -286, 30, true],
		[-392, -272, 34, true],
		[-520, -262, 40, true],
		[418, -258, 38, true],
		[336, -262, 40, false],
		[350, -254, 46, false],
		[520, -236, 46, true],
		[-372, -222, 50, false],
		[-388, -212, 58, false],
		[-476, -186, 56, true],
		[402, -170, 58, false],
		[578, -160, 58, true],
		[-590, -130, 62, true],
		[-410, -90, 64, false],
		[388, -58, 60, false],
		[512, -40, 70, true],
		[-500, -10, 72, true],
		[430, 60, 66, false],
		[-440, 110, 70, false],
		[-590, 160, 80, true],
		[560, 170, 80, true],
	];
	trees.forEach(([dx, dy, size, isPine], i) => {
		// Shadows fall to the lower right.
		for (let j = 0; j < size * 0.5; j++) {
			for (let k = -2; k <= 3; k++) {
				const at = picture.get(centreX + dx + j + k, centreY + dy + Math.round(j * 0.42));
				if (at && dy > HORIZON + 20) {
					picture.set(centreX + dx + j + k, centreY + dy + Math.round(j * 0.42), [
						at[0] * 0.66,
						at[1] * 0.66,
						at[2] * 0.74,
					]);
				}
			}
		}
		if (isPine) umbrellaPine(place, dx, dy, size, 30 + i * 5);
		else cypress(place, dx, dy, size, 30 + i * 5);
	});
}
