/** The colosseum: a sand platform inside an overgrown Roman ruin, on a sunny day in the 1600s. */
import { metres } from "../../vocab";
import type { Arena } from "../define";
import { sunlit } from "./light";
import { loadScene } from "./scene";

export const colosseum: Arena = {
	name: "Colosseum",
	/** Off to one side: cover for whoever gets there, without blocking the middle. */
	column: { x: metres(-3.4), y: metres(-0.7), radius: metres(0.85) },
	light: sunlit,
	load: () => loadScene(colosseum.column),
};
