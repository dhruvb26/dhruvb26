import type { ArrowShape } from "../model/arrow-shape";

interface Props extends ArrowShape {
	/** World units per on-screen pixel. */
	unit: number;
	isDashed?: boolean;
}

export function Arrow({ shaft, head, strokeWidth, unit, isDashed = false }: Props) {
	return (
		<g className="arrow" strokeWidth={strokeWidth}>
			<path d={shaft} strokeDasharray={isDashed ? `${unit} ${unit * 6}` : undefined} />
			<path d={head} />
		</g>
	);
}
