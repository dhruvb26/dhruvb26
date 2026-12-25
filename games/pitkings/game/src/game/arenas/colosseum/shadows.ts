/** Hard-edged shadows the sun throws across the sand. */
import { type Context2D, context2d, createCanvas } from "../../render/canvas";
import { type Frame, sheetOf, smoothFighter, toScreen } from "../../render/frame";
import { choosePose } from "../../render/pose";
import { drawPose } from "../../render/sprites";
import type { Fighter, Vec } from "../../types";
import { SHADOW } from "./light";
import { STAGE } from "./stage";

const COLOR = "#4a2f3a";
const STRENGTH = 0.36;

export class CastShadows {
	/** Shadows are drawn here first, so that where two overlap they do not get darker. */
	private readonly layer = context2d(createCanvas(STAGE.width, STAGE.height));

	constructor(private readonly column: Vec) {}

	/** Lay whatever `draw` paints (feet at 0, 0) flat on the ground, away from the sun. */
	private layFlat(x: number, y: number, draw: (context: Context2D) => void): void {
		this.layer.setTransform(1, 0, -SHADOW.right, -SHADOW.down, Math.round(x), Math.round(y));
		draw(this.layer);
	}

	draw(frame: Frame): void {
		const { layer } = this;
		const { context, world, arena, view } = frame;
		const left = view.centreX - STAGE.centreX;
		const top = view.centreY - STAGE.centreY;
		layer.setTransform(1, 0, 0, 1, 0, 0);
		layer.globalCompositeOperation = "source-over";
		layer.imageSmoothingEnabled = false;
		layer.clearRect(0, 0, STAGE.width, STAGE.height);

		const { sprite, footX, footY } = arena.column;
		const [columnX, columnY] = toScreen(frame, this.column);
		this.layFlat(columnX - left, columnY - top, (flat) => flat.drawImage(sprite, -footX, -footY));
		for (const fighter of world.fighters) {
			if (!hasShadow(fighter)) continue;
			const position = smoothFighter(frame, fighter);
			const [x, y] = toScreen(frame, position);
			const [, inAir] = toScreen(frame, position, position.z);
			const height = y - inAir;
			const sheet = sheetOf(frame, fighter);
			const pose = choosePose(fighter, sheet, world.time);
			this.layFlat(x - left + height * SHADOW.right, y - top + height * SHADOW.down, (flat) =>
				drawPose(flat, sheet, sheet.inSun, pose, 0, 2),
			);
		}

		// One flat colour, and only on the platform.
		layer.setTransform(1, 0, 0, 1, 0, 0);
		layer.globalCompositeOperation = "source-in";
		layer.fillStyle = COLOR;
		layer.fillRect(0, 0, STAGE.width, STAGE.height);
		layer.globalCompositeOperation = "destination-in";
		layer.beginPath();
		layer.ellipse(STAGE.centreX, STAGE.centreY, STAGE.radiusX, STAGE.radiusY, 0, 0, Math.PI * 2);
		layer.fill();
		context.globalAlpha = STRENGTH;
		context.drawImage(layer.canvas, left, top);
		context.globalAlpha = 1;
	}
}

const hasShadow = ({ dead, eliminated, falling }: Fighter) => !(dead > 0 || eliminated || falling);
