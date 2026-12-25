/**
 * Ties the pieces together: owns the world, the renderer and the frame loop.
 * React only creates it, hands it a scene, and destroys it.
 */
import { SETTINGS, type Settings } from "../settings";
import { STEP, step } from "./engine/step";
import { createWorld, idleInput } from "./engine/world";
import { Controls } from "./input/controls";
import { DoubleTapCharge } from "./input/double-tap";
import { ARENAS, HEROES } from "./registry";
import { Renderer } from "./render/renderer";
import type { Insets, Viewport } from "./render/view";
import type { Input, World } from "./types";

/** Something else than the match on the same stage: the character preview is one. */
export interface Scene {
	readonly world: World;
	readonly camera: Settings["camera"];
	/** 1 is normal speed, 0 holds still. */
	readonly speed: number;
	/** Called before every step with what the player asks for. Returns what the fighter gets. */
	direct(input: Input): Input;
	/** Called after every step. */
	settle(): void;
}

/** After a long pause (a hidden tab, say) catch up at most this much. */
const MAX_FRAME = 0.1;

const newMatch = (time: number): World =>
	createWorld({
		hero: HEROES[0],
		arena: ARENAS[0],
		// `?super=1` starts with full meters.
		fullMeters: new URLSearchParams(window.location.search).has("super"),
		time,
	});

export class Game {
	readonly controls = new Controls();
	renderer: Renderer | null = null;
	/** Something opaque covers the whole stage, so do not bother running it. */
	isCovered = false;

	private match = newMatch(0);
	private scene: Scene | null = null;
	private camera = SETTINGS.camera;
	private readonly doubleTap = new DoubleTapCharge();
	private insets: Insets = { left: 0, bottom: 0 };
	private frameRequest = 0;
	private lastFrame = 0;
	/** Simulation time owed but not yet stepped. */
	private pending = 0;
	private destroyed = false;

	constructor(private readonly canvas: HTMLCanvasElement) {
		this.controls.attach();
		window.addEventListener("resize", this.resize);
		this.start();
	}

	destroy(): void {
		this.destroyed = true;
		cancelAnimationFrame(this.frameRequest);
		window.removeEventListener("resize", this.resize);
		this.controls.detach();
	}

	get world(): World {
		return this.scene?.world ?? this.match;
	}

	startMatch(): void {
		this.match = newMatch(this.match.time);
	}

	/** Play a scene instead of the match. The match waits, and goes on after `setScene(null)`. */
	setScene(scene: Scene | null): void {
		// The clock never runs backwards: effects remember when they started.
		this.match.time = Math.max(this.match.time, this.world.time);
		this.scene = scene;
		this.controls.releaseAll();
		this.resize();
	}

	setCamera(camera: Settings["camera"]): void {
		this.camera = camera;
		this.resize();
	}

	/** Tell the camera how much of the stage a panel covers (CSS pixels). */
	setInsets(insets: Insets): void {
		this.insets = insets;
		this.resize();
	}

	private async start(): Promise<void> {
		const renderer = await Renderer.create(this.canvas, this.viewport(), ARENAS[0], HEROES);
		if (this.destroyed) return;
		this.renderer = renderer;
		this.resize(); // in case the window changed while loading
		this.lastFrame = performance.now();
		this.frameRequest = requestAnimationFrame(this.onFrame);
	}

	private viewport(): Viewport {
		return {
			width: window.innerWidth,
			height: window.innerHeight,
			pixelRatio: window.devicePixelRatio || 1,
			insets: this.insets,
			camera: this.scene?.camera ?? this.camera,
		};
	}

	private readonly resize = () => this.renderer?.resize(this.viewport());

	private readonly onFrame = (now: number) => {
		this.frameRequest = requestAnimationFrame(this.onFrame);
		const elapsed = Math.min(MAX_FRAME, Math.max(0, now - this.lastFrame) / 1000);
		this.lastFrame = now;
		if (this.isCovered) return;
		this.pending += elapsed * (this.scene?.speed ?? 1);
		while (this.pending >= STEP) {
			this.pending -= STEP;
			this.advance();
		}
		this.renderer?.render(this.world, this.pending / STEP, SETTINGS);
	};

	private readInput(): Input {
		const input = this.controls.sample();
		if (SETTINGS.holdToCharge) return input;
		return { ...input, a: this.doubleTap.read(input.a, this.world.fighters[0], STEP) };
	}

	private advance(): void {
		// During hit-stop nobody reads input, so leave quick presses waiting until it ends.
		const input = this.world.freeze > 0 ? idleInput() : this.readInput();
		const directed = this.scene?.direct(input) ?? input;
		const { world } = this;
		const damageBefore = totalDamage(world);
		step(world, directed);
		// Not every browser can vibrate; the ones that cannot simply do nothing.
		if (totalDamage(world) > damageBefore) navigator.vibrate?.(30);
		this.scene?.settle();
		if (!this.match.running) this.startMatch();
	}
}

const totalDamage = ({ fighters }: World) => fighters[0].dmg + fighters[1].dmg;
