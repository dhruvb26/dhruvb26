/** The rival's colours. */
import { repaint } from "../../render/canvas";

/**
 * Every blue turns grey. Bright cloth and flames go to white and dark cloth to charcoal; skin
 * stays as it is. `keepsShading` leaves bright parts as bright as they were.
 */
export const greyed = (picture: HTMLCanvasElement, keepsShading = false): HTMLCanvasElement => {
	const whiten = keepsShading ? 0 : 118;
	return repaint(picture, (pixel) => {
		const [red, green, blue] = pixel;
		if (blue <= red + 6) return;
		const light = red * 0.25 + green * 0.5 + blue * 0.25;
		const isVivid = blue > 150 && blue - red > 60;
		const grey = isVivid ? whiten + light * (1 - whiten / 268) : light * 0.95;
		pixel.set([grey * 0.98, grey * 0.985, Math.min(255, grey * 1.04 + 3)]);
	});
};
