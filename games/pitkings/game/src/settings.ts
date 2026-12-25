/** How the game runs. There is no settings screen: change the defaults here. */
export interface Settings {
	/** How much of the colosseum is on screen. Keys 1, 2 and 3 change it while playing. */
	camera: "close" | "normal" | "wide";
	screenShake: boolean;
	/** No white flashes and no fast blinking. */
	reduceFlashes: boolean;
	/** Hold A to charge. When off, a double tap starts a charge that runs by itself. */
	holdToCharge: boolean;
	/** Touch controls: which thumb steers, and how large the buttons are (1 to 10). */
	stickSide: "left" | "right";
	buttonSize: number;
}

export const SETTINGS: Readonly<Settings> = {
	camera: "normal",
	screenShake: true,
	reduceFlashes: false,
	holdToCharge: true,
	stickSide: "left",
	buttonSize: 5,
};
