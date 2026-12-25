/** The pictures the colosseum is made of, prepared once at start-up. */
import { canvasFrom, loadImage, repaint } from "../../render/canvas";
import type { Frame } from "../../render/frame";
import type { Arena, ArenaArt } from "../define";
import { Birds } from "./birds";
import colosseumUrl from "./colosseum.png";
import nearUrl from "./colosseum-near.png";
import { loadColumn } from "./column";
import { loadCrowd } from "./crowd";
import { drawMotes } from "./motes";
import platformUrl from "./platform.png";
import { CastShadows } from "./shadows";
import { SCENE, STAGE } from "./stage";

/** Tall screens can see past the painted scene: more sky above it, more meadow below. */
const SKY = "#4c93d4";
const MEADOW = "#a4a05b";

const darkened = (source: HTMLCanvasElement, red: number, green: number, blue: number) =>
	repaint(source, (pixel) => {
		pixel[0] *= red;
		pixel[1] *= green;
		pixel[2] *= blue;
	});

export async function loadScene(at: Arena["column"]): Promise<ArenaArt> {
	const [colosseum, near, platform, crowd, column] = await Promise.all([
		loadImage(colosseumUrl).then(canvasFrom),
		loadImage(nearUrl).then(canvasFrom),
		loadImage(platformUrl).then(canvasFrom),
		loadCrowd(),
		loadColumn(at.radius),
	]);
	const shadows = new CastShadows(at);
	const birds = new Birds();
	const place = ({ context, view }: Frame, picture: HTMLCanvasElement, middle: Middle) =>
		context.drawImage(picture, view.centreX - middle.centreX, view.centreY - middle.centreY);

	return {
		stage: STAGE,
		skyHeight: SCENE.centreY,
		shade: darkened(platform, 0.8, 0.74, 0.8),
		night: darkened(platform, 0.6, 0.53, 0.62),
		column,
		drawSurroundings(frame) {
			const { context, view } = frame;
			context.fillStyle = SKY;
			context.fillRect(0, 0, view.width, view.centreY);
			context.fillStyle = MEADOW;
			context.fillRect(0, view.centreY, view.width, view.height - view.centreY);
			place(frame, colosseum, SCENE);
			crowd.draw(frame, "far");
		},
		drawPlatform: (frame) => place(frame, platform, STAGE),
		drawForeground(frame) {
			place(frame, near, SCENE);
			crowd.draw(frame, "near");
		},
		drawShadows: (frame) => shadows.draw(frame),
		drawAir(frame) {
			drawMotes(frame);
			birds.draw(frame);
		},
	};
}

type Middle = Pick<ArenaArt["stage"], "centreX" | "centreY">;
