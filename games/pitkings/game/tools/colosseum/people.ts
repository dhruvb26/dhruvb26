/** The audience: small figures in 17th-century dress, each with a few poses. */
import { type Color, Picture, RAMPS, type RampName } from "./picture";

/** One cell of the sheet. Columns: pose x view x light. Rows: looks. */
export const CELL = { width: 15, height: 20 };
/** Two idle poses, then two with the arms up. */
export const POSES = 4;

type Hat = "brim" | "plume" | "hood" | "veil" | "cap" | "bare" | "long" | "tonsure" | "straw";
interface Look {
	hat: Hat;
	hatCloth: RampName;
	coat: RampName;
	/** White collar, or a bodice with pale sleeves. */
	trim?: "collar" | "sleeves" | "cape";
	isSmall?: boolean;
}

const LOOKS: Look[] = [
	{ hat: "brim", hatCloth: "black", coat: "brown", trim: "collar" },
	{ hat: "veil", hatCloth: "white", coat: "red", trim: "sleeves" },
	{ hat: "hood", hatCloth: "brown", coat: "brown" },
	{ hat: "plume", hatCloth: "black", coat: "blue", trim: "collar" },
	{ hat: "long", hatCloth: "brown", coat: "ochre", trim: "sleeves" },
	{ hat: "brim", hatCloth: "brown", coat: "olive", trim: "cape" },
	{ hat: "tonsure", hatCloth: "black", coat: "black" },
	{ hat: "straw", hatCloth: "ochre", coat: "white" },
	{ hat: "cap", hatCloth: "red", coat: "cream", isSmall: true },
	{ hat: "bare", hatCloth: "black", coat: "olive", trim: "collar" },
	{ hat: "veil", hatCloth: "cream", coat: "blue", trim: "sleeves" },
	{ hat: "brim", hatCloth: "black", coat: "red", trim: "cape" },
	{ hat: "bare", hatCloth: "ochre", coat: "brown", trim: "sleeves" },
	{ hat: "straw", hatCloth: "ochre", coat: "ochre", isSmall: true },
];

function paintPerson(look: Look, pose: number, isBack: boolean): Picture {
	const cell = new Picture(CELL.width, CELL.height);
	const coat = RAMPS[look.coat];
	const hat = RAMPS[look.hatCloth];
	const skin = RAMPS.skin;
	const white = RAMPS.white;
	const isUp = pose >= 2;
	const middle = 7;
	const lift = isUp ? 4 : 0;
	const foot = CELL.height - 2;
	const shoulder = foot - 8 - lift + (look.isSmall ? 2 : 0) + (pose === 1 ? 1 : 0);
	const box = (x: number, y: number, width: number, height: number, fill: Color) =>
		cell.rect(middle + x, y, width, height, fill);

	// Knees and robe, then the body. The light comes from the left.
	const waist = shoulder + 4;
	const lap = isUp ? 3 : 4;
	box(-lap, waist, lap * 2, foot - waist + 1, coat[0]);
	box(-lap, waist, lap - 1, foot - waist + 1, coat[1]);
	box(-3, shoulder, 6, 4, coat[1]);
	box(-3, shoulder, 3, 4, coat[2]);
	box(-3, shoulder, 1, 3, coat[3]);
	if (look.trim === "cape") {
		box(2, shoulder, 2, foot - shoulder - 1, coat[0]);
		box(-4, shoulder + 1, 1, foot - shoulder - 2, coat[2]);
	}
	const sleeve = look.trim === "sleeves" ? white[2] : coat[2];
	const sleeveDark = look.trim === "sleeves" ? white[1] : coat[0];
	if (isUp) {
		// Arms up in a wide V, then a little higher and closer.
		const spread = pose === 2 ? 1 : 0;
		const reach = 4 - spread;
		box(-4, shoulder - 1, 1, 3, sleeve);
		box(3, shoulder - 1, 1, 3, sleeveDark);
		box(-5, shoulder - 3, 1, 3, sleeve);
		box(4, shoulder - 3, 1, 3, sleeveDark);
		box(-5 - spread, shoulder - reach - 2, 1, 2, skin[3]);
		box(4 + spread, shoulder - reach - 2, 1, 2, skin[2]);
	} else {
		box(-4, shoulder + 1, 1, 3, sleeve);
		box(3, shoulder + 1, 1, 3, sleeveDark);
		if (!isBack) box(-1, shoulder + 4, 2, 1, skin[2]);
	}
	if (look.trim === "collar") box(-2, shoulder, 4, 1, white[3]);
	paintHead(box, look.hat, hat, shoulder - 4, isBack, pose === 1 ? 1 : 0);
	cell.outline(RAMPS.stone[0], 0, 0, CELL.width, CELL.height);
	return cell;
}

type Box = (x: number, y: number, width: number, height: number, fill: Color) => void;

function paintHead(
	box: Box,
	kind: Hat,
	cloth: readonly Color[],
	top: number,
	isBack: boolean,
	turn: number,
) {
	const skin = RAMPS.skin;
	const covered = kind === "hood" || kind === "veil";
	box(-2, top, 4, 4, isBack ? (covered ? cloth[1] : RAMPS.brown[0]) : skin[2]);
	if (!isBack) {
		box(-2, top + 1, 1, 2, skin[3]);
		box(1, top + 1, 1, 3, skin[1]);
		box(-1 - turn, top + 2, 1, 1, RAMPS.brown[0]);
		box(1 - turn, top + 2, 1, 1, RAMPS.brown[0]);
	}
	if (kind === "brim" || kind === "plume" || kind === "straw") {
		box(-4, top, 8, 1, cloth[1]);
		box(-4, top, 4, 1, cloth[2]);
		box(-2, top - 2, 4, 2, cloth[1]);
		box(-2, top - 2, 2, 1, cloth[2]);
		if (kind === "plume") {
			box(1, top - 3, 2, 1, RAMPS.white[3]);
			box(2, top - 2, 2, 1, RAMPS.white[2]);
		}
	} else if (covered) {
		box(-2, top - 1, 4, 1, cloth[2]);
		box(-3, top, 1, 4, cloth[2]);
		box(2, top, 1, 4, cloth[0]);
		box(-2, top, 4, 1, cloth[1]);
	} else if (kind === "tonsure") {
		box(-2, top - 1, 4, 1, skin[3]);
		box(-2, top, 4, 1, cloth[1]);
	} else {
		box(-2, top - 1, 4, 1, cloth[2]);
		box(-2, top, 4, 1, cloth[1]);
		if (kind === "long") {
			box(-3, top, 1, 5, cloth[2]);
			box(2, top, 1, 5, cloth[1]);
		}
	}
}

export function paintPeople(): Picture {
	const sheet = new Picture(CELL.width * POSES * 4, CELL.height * LOOKS.length);
	LOOKS.forEach((look, row) => {
		for (let pose = 0; pose < POSES; pose++) {
			for (const [column, isBack, dark] of [
				[0, false, false],
				[1, true, false],
				[2, false, true],
				[3, true, true],
			] as const) {
				const left = (column * POSES + pose) * CELL.width;
				sheet.stamp(paintPerson(look, pose, isBack), left, row * CELL.height, { dark });
			}
		}
	});
	return sheet;
}
export const LOOK_COUNT = LOOKS.length;
