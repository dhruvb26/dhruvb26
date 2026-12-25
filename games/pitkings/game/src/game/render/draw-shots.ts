import type { Shot } from "../types";
import { plotLine } from "./canvas";
import { drawStack } from "./draw-stack";
import { contactShadow, dot, type Frame, smoothFighter, smoothShot, toScreen } from "./frame";
import { Grid } from "./grid";
import { hash } from "./noise";
import { ID } from "./palette";
import { SQUASH } from "./view";

/** Height shots fly at. */
const FLIGHT_HEIGHT = 0.9;

/** Spinning top: four frames of a striped disc on its tip. */
const TOP_FRAMES = [0, 1, 2, 3].map((frame) => {
	const grid = new Grid(15, 13);
	for (let y = 0; y < 10; y++) {
		for (let x = 0; x < 15; x++) {
			const dx = x - 7;
			const dy = (y - 5) * 1.6;
			const radius = Math.hypot(dx, dy);
			if (radius >= 6.6) continue;
			const stripe = (Math.atan2(dy, dx) / (Math.PI * 2) + 1 + frame / 4) % 0.5;
			let id = ID.v1;
			if (radius > 5.3) id = ID.n0;
			else if (radius < 1.6 || stripe < 0.1) id = ID.w0;
			else if (stripe < 0.26) id = ID.v2;
			grid.set(x, y, id);
		}
	}
	grid.set(6, 10, ID.n0);
	grid.set(7, 10, ID.s6);
	grid.set(8, 10, ID.n0);
	grid.set(7, 11, ID.s4);
	grid.set(7, 12, ID.n0);
	return grid.toCanvas();
});

/** Where a shot is on screen and which way it is travelling there. */
interface Flight {
	x: number;
	y: number;
	aheadX: number;
	aheadY: number;
}

export function drawShot(frame: Frame, shot: Shot): void {
	const [x, y] = toScreen(frame, smoothShot(frame, shot), FLIGHT_HEIGHT);
	const screenVx = shot.vx - shot.vy;
	const screenVy = (shot.vx + shot.vy) * SQUASH;
	const speed = Math.hypot(screenVx, screenVy) || 1;
	const flight = { x, y, aheadX: screenVx / speed, aheadY: screenVy / speed };
	if (shot.kind === "stack") drawLaunchedStack(frame, shot, flight);
	else if (shot.kind === "ripcord") drawRipcord(frame, shot, flight);
	else drawTop(frame, shot, flight);
}

function drawLaunchedStack(frame: Frame, shot: Shot, { x, y, aheadX, aheadY }: Flight): void {
	const flicker = Math.floor(frame.world.time * 30);
	for (let i = 0; i < 6; i++) {
		const side = (i - 2.5) * 5;
		const length = 16 + hash(i, flicker) * 18;
		const startX = x - aheadY * side;
		const startY = y - 4 + aheadX * side;
		plotLine(
			startX - aheadX * 14,
			startY - aheadY * 14,
			startX - aheadX * (14 + length),
			startY - aheadY * (14 + length),
			(px, py, index) => {
				dot(frame, px, py + 1, 1, 1, "b1");
				dot(frame, px, py, 1, 1, index < 8 ? "w0" : "d3");
			},
		);
	}
	const at = smoothShot(frame, shot);
	drawStack(frame, at.x, at.y, 0.3, 0);
}

/** A whipping violet cord from the thrower's hand to a hooked tip. */
function drawRipcord(frame: Frame, shot: Shot, { x, y, aheadX, aheadY }: Flight): void {
	const [handX, handY] = toScreen(frame, smoothFighter(frame, shot.owner), FLIGHT_HEIGHT);
	plotLine(handX, handY, x, y, (px, py, index) => {
		const wave = Math.round(Math.sin(index * 0.35 + frame.world.time * 40));
		dot(frame, px, py + wave + 1, 1, 1, "n1");
		dot(frame, px, py + wave, 1, 1, index % 6 < 2 ? "w0" : "v2");
		dot(frame, px, py + wave - 1, 1, 1, "v0");
	});
	dot(frame, x - 4, y - 3, 8, 7, "n0");
	dot(frame, x - 3, y - 2, 6, 5, "v1");
	dot(frame, x - 1, y - 2, 4, 2, "v2");
	dot(frame, x - 1, y, 2, 2, "n0");
	dot(frame, x + aheadX * 6, y + aheadY * 6, 2, 2, "w0");
}

function drawTop(frame: Frame, shot: Shot, { x, y, aheadX, aheadY }: Flight): void {
	const { time } = frame.world;
	const [shadowX, shadowY] = toScreen(frame, smoothShot(frame, shot));
	contactShadow(frame, shadowX, shadowY, 6);
	for (let i = 3; i < 24; i++) {
		const wave = Math.sin(i * 0.6 - time * 45) * Math.min(3, i * 0.2);
		const size = i < 12 ? 2 : 1;
		const color = i < 8 ? "v2" : i < 16 ? "v1" : "v0";
		const px = x - aheadX * (i + 4) - aheadY * wave;
		const py = y - aheadY * (i + 4) + aheadX * wave;
		dot(frame, px, py, size, size, color);
	}
	for (const side of [-5, 5]) {
		const startX = x - aheadY * side;
		const startY = y + aheadX * side;
		plotLine(
			startX - aheadX * 8,
			startY - aheadY * 8,
			startX - aheadX * 20,
			startY - aheadY * 20,
			(px, py, index) => {
				if (index % 4 < 3) dot(frame, px, py, 1, 1, "w0");
			},
		);
	}
	frame.context.drawImage(TOP_FRAMES[Math.floor(time * 24) % 4], x - 7, y - 5);
}
