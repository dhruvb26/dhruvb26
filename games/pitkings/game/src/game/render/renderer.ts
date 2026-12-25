/** Draws one frame: arena, fighters and HUD, in back-to-front order. */
import { clamp } from "../engine/math";
import type { GameOptions } from "../game";
import { ARENA } from "../rules";
import type { Fighter, Vec, World } from "../types";
import {
	type Arena,
	drawNearStands,
	drawPlatform,
	drawSurroundings,
	loadArena,
} from "./arena/arena";
import { drawBirds } from "./arena/birds";
import { drawCastShadows } from "./arena/shadows";
import { Camera } from "./camera";
import { type Context2D, context2d, createCanvas } from "./canvas";
import {
	DragonPainter,
	type DragonSheets,
	drawDragonWarning,
	loadDragonSheets,
	standsInFront,
} from "./draw-dragon";
import { drawHitStar, drawMotes, drawParticle } from "./draw-effects";
import { DashTrail, drawFighter, drawGroundMarks, drawRivalMarker } from "./draw-fighters";
import { drawShot } from "./draw-shots";
import { drawFloatingText, loadTextFonts } from "./floating-text";
import { contactShadow, type Frame, toScreen } from "./frame";
import { type FighterSheets, loadFighterSheets } from "./sprites";
import { ACROSS, computeView, type View, type Viewport } from "./view";

/** A sprite waiting to be drawn, sorted by how close it stands to the viewer. */
interface Layered {
	at: Vec;
	depth: number;
	draw: () => void;
}

/** Fighters who fell off the far side pass behind the platform. */
const isBehind = (fighter: Fighter) =>
	fighter.falling && fighter.z < -0.4 && fighter.x + fighter.y < 0;

function shakeOffset({ shake }: World): Vec {
	if (shake <= 0.2) return { x: 0, y: 0 };
	const jitter = () => (Math.random() * 2 - 1) * shake * 0.4;
	return { x: jitter(), y: jitter() * 0.6 };
}

export class Renderer {
	private readonly screen: Context2D;
	private readonly buffer = context2d(createCanvas(1, 1));
	/** Only used when the zoom is not a whole number. */
	private readonly enlarged = context2d(createCanvas(1, 1));
	private readonly dashTrail = new DashTrail();
	private readonly dragonPainter: DragonPainter;
	private view: View;
	private readonly camera = new Camera();
	private lastTime = 0;

	/** Load the artwork, then build a renderer that is ready to draw. */
	static async create(canvas: HTMLCanvasElement, viewport: Viewport): Promise<Renderer> {
		const [arena, sheets, dragons] = await Promise.all([
			loadArena(),
			loadFighterSheets(),
			loadDragonSheets(),
			loadTextFonts(),
		]);
		return new Renderer(canvas, viewport, arena, sheets, dragons);
	}

	private constructor(
		private readonly canvas: HTMLCanvasElement,
		viewport: Viewport,
		private readonly arena: Arena,
		private readonly sheets: FighterSheets,
		dragons: DragonSheets,
	) {
		this.dragonPainter = new DragonPainter(dragons);
		this.screen = context2d(canvas);
		this.view = computeView(viewport);
		this.fitCanvases();
	}

	resize(viewport: Viewport): void {
		const next = computeView(viewport);
		if (JSON.stringify(next) === JSON.stringify(this.view)) return;
		this.view = next;
		this.fitCanvases();
	}

	private fitCanvases(): void {
		const { view, canvas, buffer } = this;
		canvas.width = view.deviceWidth;
		canvas.height = view.deviceHeight;
		buffer.canvas.width = view.width;
		buffer.canvas.height = view.height;
	}

	render(world: World, blend: number, options: GameOptions): void {
		const { buffer: context, arena, dashTrail } = this;
		const elapsed = clamp(world.time - this.lastTime, 0, 0.1);
		this.lastTime = world.time;
		const shake = options.screenShake ? shakeOffset(world) : { x: 0, y: 0 };
		const centre = this.camera.update(this.view, world, elapsed, shake);
		const view = { ...this.view, centreX: centre.x, centreY: centre.y };
		const frame: Frame = {
			context,
			view,
			world,
			arena,
			sheets: this.sheets,
			blend,
			calm: options.reduceFlashes,
		};

		context.setTransform(1, 0, 0, 1, 0, 0);
		context.imageSmoothingEnabled = false;
		this.drawArena(frame);
		this.drawScene(frame);

		dashTrail.draw(frame);
		drawRivalMarker(frame, world.fighters[1]);
		this.present();
		for (const text of world.texts) drawFloatingText(this.screen, frame, text);
	}

	/** The colosseum, with whoever is falling between the platform and the stands. */
	private drawArena(frame: Frame): void {
		const { fighters } = frame.world;
		drawSurroundings(frame);
		for (const fighter of fighters) {
			if (isBehind(fighter)) drawFighter(frame, fighter, this.dashTrail);
		}
		drawPlatform(frame);
		for (const fighter of fighters) {
			if (fighter.falling && !isBehind(fighter)) drawFighter(frame, fighter, this.dashTrail);
		}
		drawNearStands(frame);
	}

	private drawScene(frame: Frame): void {
		const { context, world, arena } = frame;
		const { fighters, shots, dragons, particles } = world;
		const { column } = ARENA;
		const [columnX, columnY] = toScreen(frame, column);
		drawCastShadows(frame, column);
		contactShadow(frame, columnX + 2, columnY + 1, column.radius * ACROSS);
		for (const dragon of dragons) drawDragonWarning(frame, dragon);
		for (const fighter of fighters) drawGroundMarks(frame, fighter);

		const items: Layered[] = [
			{
				at: column,
				depth: column.x + column.y,
				draw: () => {
					const { sprite, footX, footY } = arena.column;
					context.drawImage(sprite, columnX - footX, columnY - footY);
				},
			},
			...shots.map((shot) => ({
				at: shot,
				depth: shot.x + shot.y,
				draw: () => drawShot(frame, shot),
			})),
			...fighters
				.filter((fighter) => !fighter.falling)
				.map((fighter) => ({
					at: fighter,
					depth: fighter.x + fighter.y,
					draw: () => drawFighter(frame, fighter, this.dashTrail),
				})),
		];
		items.sort((a, b) => a.depth - b.depth);
		const isInFront = ({ at }: Layered) => dragons.every((dragon) => standsInFront(dragon, at));
		for (const item of items) if (!isInFront(item)) item.draw();
		for (const dragon of dragons) this.dragonPainter.draw(frame, dragon);
		for (const item of items) if (isInFront(item)) item.draw();
		for (const particle of particles) drawParticle(frame, particle);
		drawMotes(frame);
		drawBirds(frame);
		if (!frame.calm) for (const text of world.texts) drawHitStar(frame, text);
	}

	/** Scale the finished frame up to the real screen. */
	private present(): void {
		const { buffer, screen, enlarged, view } = this;
		const { width, height, zoom } = view;
		if (Number.isInteger(zoom)) {
			screen.imageSmoothingEnabled = false;
			screen.drawImage(buffer.canvas, 0, 0, width * zoom, height * zoom);
			return;
		}
		// Between whole sizes: enlarge past the target, then shrink smoothly. Pixels stay crisp and
		// all the same size, with only their edges softened.
		const whole = Math.ceil(zoom);
		if (enlarged.canvas.width !== width * whole || enlarged.canvas.height !== height * whole) {
			enlarged.canvas.width = width * whole;
			enlarged.canvas.height = height * whole;
		}
		enlarged.imageSmoothingEnabled = false;
		enlarged.drawImage(buffer.canvas, 0, 0, width * whole, height * whole);
		screen.imageSmoothingEnabled = true;
		screen.imageSmoothingQuality = "high";
		screen.drawImage(enlarged.canvas, 0, 0, width * zoom, height * zoom);
	}
}
