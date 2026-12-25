/**
 * The rules every match follows, whoever fights and wherever. What a hero or a move can do is in
 * its own file under heroes/, and what stands in the way is in the arena's under arenas/.
 */
import {
	count,
	type Hit,
	type Mass,
	metres,
	metresPerSecond,
	metresPerSecondSquared,
	type Percent,
	seconds,
	share,
} from "./vocab";

/** The round fighting platform. Step past `radius` and you fall. */
export const PLATFORM = {
	/** About a second's run from the middle to the rim. */
	radius: metres(7),
	/** Where each fighter starts. They drop back in half as far from the centre. */
	startMarks: [
		{ x: metres(-3.5), y: metres(1.5) },
		{ x: metres(3.5), y: metres(-1.5) },
	],
} as const;

export const RULES = {
	/** Lives per match: a match lasts about two minutes. */
	stocks: count(3),
	/** Three times the real thing, so falls are over quickly. */
	gravity: metresPerSecondSquared(30),
	/** A faller is out this far down: about a second to try and get back. */
	outBelow: metres(-14),
	/** How quickly a shove wears off, per second. Higher means shorter flights. */
	shoveWearsOff: 3.2,
	/** Nobody can be hit for this long after the start, and after dropping back in. */
	safeAtStart: seconds(1),
	safeAfterFall: seconds(2),
	/** Between a ring-out and dropping back in. */
	returnsAfter: seconds(1.1),
	returnsFrom: metres(7),
	/** After the deciding ring-out: time to see it before the next match. */
	endsAfter: seconds(1.4),
	/** While falling you can still climb back if you are no deeper than this. */
	climbsBackFrom: metres(-1.3),
	/** Aim help: how closely you must already face the rival (1 is exactly) for a move to lock on. */
	aimHelp: share(0.72),
	/** What is left of your walking speed in the air. */
	steersInAir: share(0.35),
	/** Whoever is hit cannot act for this long, and longer the harder they are shoved. */
	stunned: seconds(0.14),
	stunnedPerSpeed: 0.022,
	/** The fight holds its breath on a hit, longer for a hard one, never longer than a blink. */
	hitStop: seconds(0.03),
	hitStopPerSpeed: 0.004,
	hitStopAtMost: seconds(0.11),
	/** From this shove on, a hit throws big sparks and gets the crowd going. */
	hardHit: metresPerSecond(12),
} as const;

/** How fast a hit throws someone who is `damage` percent hurt and weighs `weight`. */
export const shoveSpeed = ({ shove, shovePer100 }: Hit, damage: Percent, weight: Mass) =>
	metresPerSecond((shove + (shovePer100 * damage) / 100) / weight);

/** How far a shove of that speed carries before it has worn off. */
export const shoveDistance = (speed: number) => metres(speed / RULES.shoveWearsOff);
