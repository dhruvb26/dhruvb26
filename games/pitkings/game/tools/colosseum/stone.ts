/** Colours the ruin: travertine blocks, arches, stairs, and the plants growing out of them. */
import { ACROSS } from "../../src/game/render/view";
import { type Color, clamp, hash, noise, shade, shadowed } from "../picture";
import { BAY, type Hit, isCollapsed, isShaded, isStair, nearness, SUN } from "./bowl";

/** Distance outside an arch in pixels; negative inside it. */
function archDistance(fromMiddle: number, above: number, halfWidth: number, spring: number) {
	if (above < spring) return Math.abs(fromMiddle) - halfWidth;
	return Math.hypot(fromMiddle, above - spring) - halfWidth;
}

/** Tone of one block among its neighbours: dark joints, a lit upper left edge, a few cracks. */
function masonry(along: number, down: number, length: number, course: number, seed: number) {
	const row = Math.floor(down / course);
	const shifted = along + (row % 2) * (length / 2) + 9000;
	const block = Math.floor(shifted / length);
	const x = shifted - block * length;
	const y = down - row * course;
	if (x < 1 || y < 1) return -2.6;
	const tone = (hash(block, row, seed) - 0.5) * 1.3;
	const edge = x < 2 || y < 2 ? 1 : 0;
	const isCracked = hash(block, row, seed + 1) > 0.72;
	const crack = isCracked && Math.abs(x - length * 0.4 - (y - course / 2) * 0.8) < 0.6 ? -1.2 : 0;
	const stain = noise(shifted / 13, down / 17, seed + 2) > 0.7 ? -0.8 : 0;
	return tone + edge + crack + stain;
}

/** Ivy hanging over an edge, `below` pixels down. */
function ivy(along: number, below: number, x: number, y: number, seed: number): Color | null {
	const thick = noise(along / 26, 0, seed) - 0.6;
	if (thick <= 0) return null;
	const length = thick * 95 + (hash(Math.floor(along / 4), seed) - 0.5) * 12;
	if (below > length) return null;
	const leaf = hash(x >> 1, (y + (x >> 1)) >> 1, seed + 1);
	if (leaf < below / length - 0.55) return null;
	return shade("grass", leaf * 3.4 - 0.2, x, y);
}

/** Outer edges of arches show dark depth, or whatever is behind the ruin when they are open. */
type Paint = Color | "open";

function paintPitWall({ angle, radius, below }: Hit, light: number, x: number, y: number): Paint {
	const along = angle * radius * ACROSS;
	const green = ivy(along, below - 3, x, y, 71);
	if (green) return green;
	const gloom = clamp((below - 12) / 20, 0, 6);
	const stone = (level: number) => shade("stone", level - gloom, x, y);
	if (below < 3) return stone(light + 2.4);
	if (below < 5) return stone(light - 2.5);
	const bay = BAY * radius * ACROSS;
	const fromMiddle = along - Math.round(along / bay) * bay;
	const storey = 44;
	const down = (below - 10) % storey;
	if (below >= 10) {
		const outside = archDistance(fromMiddle, storey - 5 - down, bay * 0.27, 20);
		if (down < storey - 5 && outside < 0) {
			const reveal = outside > -2.5 && fromMiddle < 0;
			return shade("stone", reveal ? light - 2.5 - gloom : 0.4, x, y);
		}
		if (down < storey - 5 && outside < 2.5) return stone(light + 0.9);
		if (down >= storey - 5) return stone(light + (down > storey - 3 ? -1.5 : 1));
	}
	return stone(light - 0.4 + masonry(along, below, 15, 8, 72));
}

function paintGallery({ angle, radius, below, spot }: Hit, light: number, x: number, y: number) {
	const along = angle * radius * ACROSS;
	const height = 25 * (1 - 0.86 * nearness(angle));
	const green = ivy(along + 400, below - 2, x, y, 73);
	if (green) return green;
	if (below < 2) return shade("stone", light + 2.6, x, y);
	if (below < 4) return shade("stone", light + 1, x, y);
	if (below < 5 || spot.row > 0) return shade("stone", light - 3, x, y);
	const bay = BAY * radius * ACROSS;
	const fromMiddle = along - Math.round(along / bay) * bay;
	const outside = archDistance(fromMiddle, height - below, bay * 0.22, 8);
	if (outside < 0) {
		const reveal = outside > -2 && fromMiddle < 0;
		return shade("stone", reveal ? light - 1.5 : 0.7, x, y);
	}
	if (outside < 2) return shade("stone", light + 1.2, x, y);
	return shade("stone", light + masonry(along, below, 14, 7, 74), x, y);
}

function paintCrown(hit: Hit, crown: number, light: number, x: number, y: number): Paint {
	const { angle, radius, below } = hit;
	const along = angle * radius * ACROSS;
	const green = ivy(along + 900, below, x, y, 75);
	if (green) return green;
	if (below < 2) return shade("stone", light + 2.2, x, y);
	const storey = 35;
	const above = crown * 24 - below;
	const up = ((above % storey) + storey) % storey;
	if (up > storey - 2) return shade("stone", light + 2.4, x, y);
	if (up > storey - 4) return shade("stone", light + 1, x, y);
	if (up > storey - 5) return shade("stone", light - 2.6, x, y);
	const bay = BAY * radius * ACROSS;
	const fromMiddle = along - Math.round(along / bay) * bay;
	const outside = archDistance(fromMiddle, up, bay * 0.27, 15);
	if (outside < 0) {
		if (outside > -3 && fromMiddle < 0) return shade("stone", light - 2, x, y);
		return "open";
	}
	if (outside < 2) return shade("stone", light + 1.4, x, y);
	const pier = bay / 2 - Math.abs(fromMiddle);
	if (pier < 3) return shade("stone", light + (fromMiddle > 0 ? 1.4 : -0.4), x, y);
	return shade("stone", light + masonry(along, below, 13, 7, 76), x, y);
}

/** How much an upright face looking at the platform catches the sun, as a stone level. */
const faceLight = (angle: number) =>
	5.4 + 3.4 * Math.max(0, -Math.sin(angle) * SUN.across - Math.cos(angle) * SUN.away);

function paintTop(hit: Hit, x: number, y: number): Color {
	const { spot, radius, angle } = hit;
	const along = angle * radius * ACROSS;
	const far = Math.cos(angle) > 0;
	const { inward, part, row } = spot;
	if (part === "pit") return shade("stone", 0.6 + noise(x / 9, y / 6, 83), x, y);
	if (part === "seat") {
		const patch = noise(along / 19, radius * 2.3, 77);
		if (isCollapsed(angle, row) || (patch > 0.79 && !isStair(angle))) {
			// Grass over rubble: soft clumps with the odd stone showing.
			const clump = noise(x / 3.2, y / 2.4, 78);
			if (noise(x / 5, y / 3.4, 81) > 0.72) return shade("stone", 7 + clump * 2.5, x, y);
			return shade("meadow", clump * 4.2 - (hash(x, y >> 1, 82) > 0.85 ? 1 : 0), x, y);
		}
		if (inward > 0.4) return shade("stone", 6.4, x, y);
		if (far && inward < 0.07) return shade("stone", 10.6, x, y);
	}
	const deep = part === "parapet" ? 0.34 : 0.5;
	const length = isStair(angle) ? 9 : 25;
	const block = masonry(along + row * 7, (inward / deep) * 10 + 20, length, 40, 79);
	return shade("stone", (isStair(angle) ? 9.6 : 8.8) + block, x, y);
}

function paintRiser({ angle, radius, below, spot }: Hit, light: number, x: number, y: number) {
	const along = angle * radius * ACROSS;
	if (isCollapsed(angle, spot.row) && noise(x / 7, y / 6, 80) > 0.42) {
		return shade("grass", noise(x / 2, y / 2.5, 84) * 3.2, x, y);
	}
	if (below > 6) return shade("stone", light - 1.8, x, y);
	return shade("stone", light + masonry(along + spot.row * 7, 21, 25, 40, 79), x, y);
}

/** Colour of one pixel of the ruin, or "open" where the landscape shows through. */
export function paintStone(hit: Hit, crown: number, x: number, y: number): Paint {
	const { spot, isFace, radius, angle, height } = hit;
	const light = faceLight(angle);
	const dark = isShaded(radius - (isFace ? 0.06 : 0), angle, height + 0.03);
	let paint: Paint;
	if (!isFace) paint = paintTop(hit, x, y);
	else if (spot.part === "parapet") paint = paintPitWall(hit, light, x, y);
	else if (spot.part === "gallery") paint = paintGallery(hit, light, x, y);
	else if (spot.part === "crown") paint = paintCrown(hit, crown, light, x, y);
	else paint = paintRiser(hit, light, x, y);
	return paint === "open" || !dark ? paint : shadowed(paint);
}
