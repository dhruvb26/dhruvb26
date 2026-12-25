import { useBoard } from "../state/board";
import { fitBoard, stepZoom } from "../state/view-actions";

const ZOOM_STEP = 1.25;

export function ZoomControls() {
	const percent = useBoard((s) => Math.round(s.view.z * 100));
	return (
		<div className="panel zoom">
			<button type="button" aria-label="Zoom out" onClick={() => stepZoom(1 / ZOOM_STEP)}>
				–
			</button>
			<span className="zoom-level">{percent}%</span>
			<button type="button" aria-label="Zoom in" onClick={() => stepZoom(ZOOM_STEP)}>
				+
			</button>
			<button type="button" title="Fit everything (1)" onClick={() => fitBoard()}>
				Fit
			</button>
		</div>
	);
}
