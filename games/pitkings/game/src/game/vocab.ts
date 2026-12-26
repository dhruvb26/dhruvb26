/**
 * The words the rules are written in. A number in a rule always says what it measures:
 * `seconds(8)`, never a bare 8. The units exist only while type-checking; at run time they are
 * plain numbers. Mixing them up (seconds where metres belong) does not compile.
 */
declare const unit: unique symbol;
type Measured<Unit extends string> = number & { readonly [unit]: Unit };

export type Seconds = Measured<"s">;
export type Metres = Measured<"m">;
export type MetresPerSecond = Measured<"m/s">;
export type MetresPerSecondSquared = Measured<"m/s2">;
export type Degrees = Measured<"deg">;
export type DegreesPerSecond = Measured<"deg/s">;
/** Damage. 100 is not a limit: it only makes the next hit throw you further. */
export type Percent = Measured<"%">;
/** A part of a whole, 0 to 1. */
export type Share = Measured<"share">;
/** 1 is an ordinary fighter. Half of it flies twice as far. */
export type Mass = Measured<"mass">;
export type Count = Measured<"count">;

export const seconds = (value: number) => value as Seconds;
export const metres = (value: number) => value as Metres;
export const metresPerSecond = (value: number) => value as MetresPerSecond;
export const metresPerSecondSquared = (value: number) => value as MetresPerSecondSquared;
export const degrees = (value: number) => value as Degrees;
export const degreesPerSecond = (value: number) => value as DegreesPerSecond;
export const percent = (value: number) => value as Percent;
export const share = (value: number) => value as Share;
export const mass = (value: number) => value as Mass;
export const count = (value: number) => value as Count;

/** What happens to whoever is hit. `shoveSpeed` in rules.ts turns it into knockback. */
export interface Hit {
	damage: Percent;
	/** Knockback against someone unhurt... */
	shove: MetresPerSecond;
	/** ...and how much more for every 100% damage they already have. */
	shovePer100: MetresPerSecond;
	/** Comes on top of a shove they are already taking, instead of replacing it. */
	addsUp?: boolean;
}
