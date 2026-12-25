/**
 * Ties the pieces together: owns the world, the renderer and the frame loop.
 * React only creates it, tells it which match to run, and destroys it.
 */
import { STEP, step } from "./engine/step";
import { createWorld, idleInput } from "./engine/world";
import { Controls } from "./input/controls";
import { DoubleTapCharge } from "./input/double-tap";
import { Renderer } from "./render/renderer";
import type { Insets, Viewport } from "./render/view";
import type { Input, RivalMode, World } from "./types";

export interface MatchSetup {
	practice: boolean;
	rivalMode: RivalMode;
}

export interface MatchResult {
	won: boolean;
	livesLeft: number;
}

/** The player's preferences that change how the game runs. */
export interface GameOptions {
	holdToCharge: boolean;
	vibration: boolean;
	/** CSS pixels per art pixel, or "auto" to let the camera setting decide. */
	pixelScale: "auto" | 2 | 3 | 4;
	/** How much of the colosseum is on screen. */
	camera: "close" | "normal" | "wide";
	screenShake: boolean;
	reduceFlashes: boolean;
}

interface GameSetup {
	/** A preview only ever shows the bots, inside its own element instead of the whole window. */
	preview?: boolean;
}

/** After a long pause (a hidden tab, say) catch up at most this much. */
const MAX_FRAME = 0.1;

export class Game {
	readonly controls = new Controls();
	world: World = demoWorld(0);
	/** Called once when a real match is decided. */
	onMatchEnd: (result: MatchResult) => void = () => undefined;

	private renderer: Renderer | null = null;
	private readonly doubleTap = new DoubleTapCharge();
	private options: GameOptions = {
		holdToCharge: true,
		vibration: true,
		pixelScale: "auto",
		camera: "normal",
		screenShake: true,
		reduceFlashes: false,
	};
	private paused = false;
	private insets: Insets = { top: 52, right: 0, bottom: 0 };
	private frameRequest = 0;
	private lastFrame = 0;
	/** Simulation time owed but not yet stepped. */
	private pending = 0;
	private destroyed = false;

	private readonly isPreview: boolean;

	constructor(
		private readonly canvas: HTMLCanvasElement,
		{ preview = false }: GameSetup = {},
	) {
		this.isPreview = preview;
		if (!preview) this.controls.attach();
		window.addEventListener("resize", this.onResize);
		this.start();
	}

	destroy(): void {
		this.destroyed = true;
		cancelAnimationFrame(this.frameRequest);
		window.removeEventListener("resize", this.onResize);
		this.controls.detach();
	}

	startMatch({ practice, rivalMode }: MatchSetup): void {
		this.world = createWorld({
			practice,
			rivalMode,
			fullMeters: new URLSearchParams(window.location.search).has("super"),
			time: this.world.time,
		});
	}

	/** Two bots spar behind the menu until someone starts a match. */
	startDemo(): void {
		this.world = demoWorld(this.world.time);
	}

	setOptions(options: GameOptions): void {
		this.options = options;
		this.renderer?.resize(this.viewport());
	}

	/** Hold the fight still. The last picture stays on screen. */
	setPaused(paused: boolean): void {
		this.paused = paused;
		this.controls.releaseAll();
	}

	/** Tell the camera how much of each side the interface covers (CSS pixels). */
	setInsets(insets: Insets): void {
		this.insets = insets;
		this.renderer?.resize(this.viewport());
	}

	private async start(): Promise<void> {
		const renderer = await Renderer.create(this.canvas, this.viewport());
		if (this.destroyed) return;
		this.renderer = renderer;
		renderer.resize(this.viewport()); // in case the window changed while loading
		this.lastFrame = performance.now();
		this.frameRequest = requestAnimationFrame(this.onFrame);
	}

	private viewport(): Viewport {
		const { clientWidth, clientHeight } = this.canvas;
		return {
			width: this.isPreview ? clientWidth : window.innerWidth,
			height: this.isPreview ? clientHeight : window.innerHeight,
			pixelRatio: window.devicePixelRatio || 1,
			insets: this.insets,
			camera: this.options.camera,
			pixelScale: this.options.pixelScale,
		};
	}

	private readonly onResize = () => this.renderer?.resize(this.viewport());

	private readonly onFrame = (now: number) => {
		this.frameRequest = requestAnimationFrame(this.onFrame);
		const elapsed = Math.min(MAX_FRAME, Math.max(0, now - this.lastFrame) / 1000);
		this.lastFrame = now;
		if (!this.paused) this.pending += elapsed;
		while (this.pending >= STEP) {
			this.pending -= STEP;
			this.advance();
		}
		this.renderer?.render(this.world, this.pending / STEP, this.options);
	};

	private readInput(): Input {
		const input = this.controls.sample();
		if (this.options.holdToCharge) return input;
		return { ...input, a: this.doubleTap.read(input.a, this.world.fighters[0], STEP) };
	}

	/** Not every browser can vibrate; the ones that cannot simply do nothing. */
	private buzz(): void {
		const isPlaying = !this.world.fighters[0].isBot;
		if (isPlaying && this.options.vibration) navigator.vibrate?.(30);
	}

	private advance(): void {
		const { world } = this;
		const wasRunning = world.running;
		// During hit-stop nobody reads input, so leave quick presses waiting until it ends.
		const damageBefore = totalDamage(world);
		step(world, world.freeze > 0 ? idleInput() : this.readInput());
		if (totalDamage(world) > damageBefore) this.buzz();
		if (!wasRunning || world.running || !world.winner) return;

		if (world.fighters.every((fighter) => fighter.isBot)) {
			this.startDemo();
			return;
		}
		const { isBot, stocks } = world.winner;
		this.onMatchEnd({ won: !isBot, livesLeft: stocks });
	}
}

const totalDamage = ({ fighters }: World) => fighters[0].dmg + fighters[1].dmg;

const demoWorld = (time: number) => createWorld({ demo: true, time });
