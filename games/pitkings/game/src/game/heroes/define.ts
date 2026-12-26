/** What a hero and a move are made of. A new hero is a folder of these, listed in registry.ts. */
import type { Frame } from "../render/frame";
import type { ColorName } from "../render/palette";
import type { Atlas, Pose } from "../render/sprites";
import type { Button, Fighter, MoveKind, Shot, Summon, Vec, World } from "../types";
import type { Count, Hit, Mass, Metres, MetresPerSecond, Seconds, Share } from "../vocab";

/** The numbers every move has. Each move adds its own. */
export interface Tune {
	/** Before the button works again. */
	cooldown: Seconds;
	/** Between committing to the move and it going off. */
	windUp: Seconds;
	/** Each hit, if it can land more than one. */
	hit: Hit;
	/** How many of those one use can land at most. Left out means one. */
	hits?: Count;
}

/** A super also says how its meter fills and how long the caster stays planted. */
interface SuperTune extends Tune {
	plantedAfter: Seconds;
	/** Share of the meter for every 1% of damage. */
	fillsBy: { dealing: Share; taking: Share };
}

export interface Move<T extends Tune = Tune> {
	name: string;
	/** One line for the move list. */
	caption: string;
	/** Held moves share their button with a tap and go off when it is let go. */
	input: { button: Button; held: boolean };
	/** Every number of the move. Nothing else in the file is worth tuning. */
	tune: T;
	/** How far away it can still hit, worked out from its own numbers. */
	range(tune: T): Metres;
	/** Set when it also works while falling, no deeper than this. */
	worksFallingTo?: Metres;
	perform(world: World, fighter: Fighter, tune: T): void;
}

/** Checks a move, and keeps its own extra numbers visible to the rest of its file. */
export const defineMove = <T extends Tune>(
	move: Omit<Move<NoInfer<T>>, "tune"> & { tune: T },
): Move<T> => move;

/** One colouring of a hero: the player wears the first, the rival the second. */
interface Outfit {
	name: string;
	/** Dark, middle and bright, for everything drawn around the hero. */
	tones: [ColorName, ColorName, ColorName];
	/** Repaints the hero's own pictures. Leave it out to keep them as they are. */
	dye?: (picture: HTMLCanvasElement, keepsShading?: boolean) => HTMLCanvasElement;
}

/** One picture to look at in the character preview. */
interface ArtPart {
	name: string;
	width: number;
	height: number;
	/** Paint it with its top left corner at (0, 0). */
	draw(context: CanvasRenderingContext2D, slot: 0 | 1): void;
}

/** Everything a hero draws besides the sprite itself. `x` and `y` are the feet on screen. */
export interface HeroEffects {
	/** On the sand, under everyone. */
	underfoot(frame: Frame, fighter: Fighter, x: number, y: number): void;
	/** While a held move is ready to go. */
	aiming(frame: Frame, fighter: Fighter): void;
	behind(frame: Frame, fighter: Fighter, pose: Pose, x: number, y: number, tremble: number): void;
	inFront(frame: Frame, fighter: Fighter, pose: Pose, x: number, y: number, tremble: number): void;
	shot(frame: Frame, shot: Shot): void;
	/** The super: its mark on the sand, itself, and whether `at` is nearer to the viewer. */
	summonMark(frame: Frame, summon: Summon): void;
	summon(frame: Frame, summon: Summon): void;
	standsInFront(summon: Summon, at: Vec): boolean;
	/** How the super meter looks on the hero, for the character preview. */
	charge: { title: string; stages: ({ name: string } & Pick<Fighter, "special" | "supers">)[] };
	parts: { title: string; items: ArtPart[] };
}

export interface Hero {
	name: string;
	/** One line about how it plays. */
	summary: string;
	body: { weight: Mass; runs: MetresPerSecond; radius: Metres };
	atlas: Atlas;
	outfits: [Outfit, Outfit];
	moves: Record<Exclude<MoveKind, "special">, Move> & { special: Move<SuperTune> };
	/** The bot: fills in `fighter.input` once per step. */
	think(world: World, fighter: Fighter, dt: number): void;
	loadEffects(outfits: Hero["outfits"]): Promise<HeroEffects>;
}
