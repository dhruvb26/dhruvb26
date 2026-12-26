/** Draws one frame: the arena and the fighters, in back-to-front order. */

import type { Settings } from "../../settings";
import type { Arena, ArenaArt } from "../arenas/define";
import { clamp } from "../engine/math";
import type { Hero } from "../heroes/define";
import type { Fighter, Vec, World } from "../types";
import { Camera } from "./camera";
import { type Context2D, context2d, createCanvas } from "./canvas";
import { drawHitStar, drawParticle } from "./draw-effects";
import { DashTrail, drawFighter, drawGroundMarks, drawRivalMarker } from "./draw-fighters";
import { drawFloatingText, loadTextFonts } from "./floating-text";
import { contactShadow, effectsOf, type Frame, type HeroArt, toScreen } from "./frame";
import { loadFighterSheets } from "./sprites";
import { ACROSS, computeView, type View, type Viewport } from "./view";

/** The pictures of an arena and of everyone who can fight there. */
export interface Art {
	arena: ArenaArt;
	heroes: Map<Hero, HeroArt>;
}

async function loadArt(arena: Arena, heroes: Hero[]): Promise<Art> {
	const loadHero = async (hero: Hero): Promise<[Hero, HeroArt]> => {
		const [sheets, effects] = await Promise.all([
			loadFighterSheets(hero, arena.light),
			hero.loadEffects(hero.outfits),
		]);
		return [hero, { sheets, effects }];
	};
	const [arenaArt, ...heroArt] = await Promise.all([arena.load(), ...heroes.map(loadHero)]);
	return { arena: arenaArt, heroes: new Map(heroArt) };
}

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
	private readonly dashTrail = new DashTrail();
	private view: View;
	private readonly camera = new Camera();
	private lastTime = 0;

	/** Load the artwork, then build a renderer that is ready to draw. */
	static async create(
		canvas: HTMLCanvasElement,
		viewport: Viewport,
		arena: Arena,
		heroes: Hero[],
	): Promise<Renderer> {
		const [art] = await Promise.all([loadArt(arena, heroes), loadTextFonts()]);
		return new Renderer(canvas, viewport, art);
	}

	private constructor(
		private readonly canvas: HTMLCanvasElement,
		viewport: Viewport,
		readonly art: Art,
	) {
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

	/**
	 * Buffer pixels per game pixel. The arena is pixel art and gains nothing from it, but a fighter
	 * drawn finer than the arena keeps as much of its detail as the screen can show.
	 */
	private get fineness(): number {
		return Math.max(1, Math.ceil(this.view.zoom));
	}

	private fitCanvases(): void {
		const { view, canvas, buffer } = this;
		canvas.width = view.deviceWidth;
		canvas.height = view.deviceHeight;
		buffer.canvas.width = view.width * this.fineness;
		buffer.canvas.height = view.height * this.fineness;
	}

	render(world: World, blend: number, settings: Settings): void {
		const { buffer: context, art, dashTrail } = this;
		const elapsed = clamp(world.time - this.lastTime, 0, 0.1);
		this.lastTime = world.time;
		const shake = settings.screenShake ? shakeOffset(world) : { x: 0, y: 0 };
		const centre = this.camera.update(this.view, world, art.arena.skyHeight, elapsed, shake);
		const view = { ...this.view, centreX: centre.x, centreY: centre.y };
		const frame: Frame = {
			context,
			view,
			world,
			...art,
			blend,
			calm: settings.reduceFlashes,
		};

		context.setTransform(this.fineness, 0, 0, this.fineness, 0, 0);
		context.imageSmoothingEnabled = false;
		this.drawArena(frame);
		this.drawScene(frame);

		dashTrail.draw(frame);
		drawRivalMarker(frame, world.fighters[1]);
		this.present();
		for (const text of world.texts) drawFloatingText(this.screen, frame, text);
	}

	/** The arena, with whoever is falling between the platform and the foreground. */
	private drawArena(frame: Frame): void {
		const { arena, world } = frame;
		const { fighters } = world;
		arena.drawSurroundings(frame);
		for (const fighter of fighters) {
			if (isBehind(fighter)) drawFighter(frame, fighter, this.dashTrail);
		}
		arena.drawPlatform(frame);
		for (const fighter of fighters) {
			if (fighter.falling && !isBehind(fighter)) drawFighter(frame, fighter, this.dashTrail);
		}
		arena.drawForeground(frame);
	}

	private drawScene(frame: Frame): void {
		const { context, world, arena } = frame;
		const { fighters, shots, summons, particles } = world;
		const { column } = world.arena;
		const [columnX, columnY] = toScreen(frame, column);
		arena.drawShadows(frame);
		contactShadow(frame, columnX + 2, columnY + 1, column.radius * ACROSS);
		for (const it of summons) effectsOf(frame, it.owner).summonMark(frame, it);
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
				draw: () => effectsOf(frame, shot.owner).shot(frame, shot),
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
		const isInFront = ({ at }: Layered) =>
			summons.every((it) => effectsOf(frame, it.owner).standsInFront(it, at));
		for (const item of items) if (!isInFront(item)) item.draw();
		for (const it of summons) effectsOf(frame, it.owner).summon(frame, it);
		for (const item of items) if (isInFront(item)) item.draw();
		for (const particle of particles) drawParticle(frame, particle);
		arena.drawAir(frame);
		if (!frame.calm) for (const text of world.texts) drawHitStar(frame, text);
	}

	/** Put the finished frame on the real screen. */
	private present(): void {
		const { buffer, screen, view } = this;
		const { width, height, zoom } = view;
		// Between whole sizes the buffer is larger than the screen and shrinks smoothly: pixels stay
		// crisp and all the same size, with only their edges softened.
		screen.imageSmoothingEnabled = !Number.isInteger(zoom);
		screen.imageSmoothingQuality = "high";
		screen.drawImage(buffer.canvas, 0, 0, width * zoom, height * zoom);
	}
}
