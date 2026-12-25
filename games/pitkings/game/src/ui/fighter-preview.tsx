import { useEffect, useRef } from "react";
import { context2d } from "../game/render/canvas";
import { drawPose, loadFighterSheets } from "../game/render/sprites";
import type { CharacterId } from "../game/types";

const SIZE = 76;
const FACINGS = 8;
const TURN_EVERY = 700;

/** The fighter's standing sprite, turning slowly on the spot. */
export function FighterPreview({ fighter }: { fighter: CharacterId }) {
	const ref = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		let timer = 0;
		let cancelled = false;
		loadFighterSheets().then((sheets) => {
			if (cancelled || !ref.current) return;
			const context = context2d(ref.current);
			const sheet = sheets[fighter];
			let facing = 1;
			const draw = () => {
				context.clearRect(0, 0, SIZE, SIZE);
				const pose = { row: 0, column: facing % FACINGS, flip: false };
				drawPose(context, sheet, sheet.lit[1], pose, SIZE / 2, SIZE - 6);
				facing++;
			};
			draw();
			timer = window.setInterval(draw, TURN_EVERY);
		});
		return () => {
			cancelled = true;
			window.clearInterval(timer);
		};
	}, [fighter]);
	return <canvas ref={ref} className="pixels preview" width={SIZE} height={SIZE} aria-hidden />;
}
