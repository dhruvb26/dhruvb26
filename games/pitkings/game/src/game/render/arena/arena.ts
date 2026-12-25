/** The pictures the arena is made of, prepared once at start-up. */
import colosseumUrl from "../../../assets/colosseum.png";
import nearUrl from "../../../assets/colosseum-near.png";
import platformUrl from "../../../assets/platform.png";
import { canvasFrom, loadImage } from "../canvas";
import type { Frame } from "../frame";
import { Crowd, loadCrowdSheet } from "./crowd";
import { type Column, loadColumn } from "./props";
import { relit } from "./relight";
import { SCENE, STAGE } from "./stage";

/** Tall screens can see past the painted scene: more sky above it, more meadow below. */
const SKY = "#4c93d4";
const MEADOW = "#a4a05b";

export interface Arena {
	/** The ruin, the city and the sky, and the part of the stands in front of the platform. */
	colosseum: HTMLCanvasElement;
	near: HTMLCanvasElement;
	platform: HTMLCanvasElement;
	/** The platform again in soft and in deep shadow, lined up with it. */
	shade: HTMLCanvasElement;
	night: HTMLCanvasElement;
	column: Column;
	crowd: Crowd;
}

export async function loadArena(): Promise<Arena> {
	const [colosseum, near, platform, crowdSheet, column] = await Promise.all([
		loadImage(colosseumUrl).then(canvasFrom),
		loadImage(nearUrl).then(canvasFrom),
		loadImage(platformUrl).then(canvasFrom),
		loadCrowdSheet(),
		loadColumn(),
	]);
	return {
		colosseum,
		near,
		platform,
		shade: relit(platform, 0.8, 0.74, 0.8),
		night: relit(platform, 0.6, 0.53, 0.62),
		column,
		crowd: new Crowd(crowdSheet),
	};
}

/** Everything behind the platform. */
export function drawSurroundings(frame: Frame): void {
	const { context, view, arena } = frame;
	context.fillStyle = SKY;
	context.fillRect(0, 0, view.width, view.centreY);
	context.fillStyle = MEADOW;
	context.fillRect(0, view.centreY, view.width, view.height - view.centreY);
	context.drawImage(arena.colosseum, view.centreX - SCENE.centreX, view.centreY - SCENE.centreY);
	arena.crowd.draw(frame, "far");
}

export function drawPlatform({ context, view, arena }: Frame): void {
	context.drawImage(arena.platform, view.centreX - STAGE.centreX, view.centreY - STAGE.centreY);
}

/** The stands closest to the viewer. They hide whoever has fallen off the front. */
export function drawNearStands(frame: Frame): void {
	const { context, view, arena } = frame;
	context.drawImage(arena.near, view.centreX - SCENE.centreX, view.centreY - SCENE.centreY);
	arena.crowd.draw(frame, "near");
}
