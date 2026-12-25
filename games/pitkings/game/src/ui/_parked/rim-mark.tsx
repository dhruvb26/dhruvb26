/** The Rimfall mark: a fighter's square dropping off the rim. Same drawing as public/favicon.svg. */
export function RimMark() {
	return (
		<svg className="mark" viewBox="0 0 9 8" shapeRendering="crispEdges" aria-hidden="true">
			<path d="M0 0h5v2H0zM0 3h4v1H0zM0 5h3v1H0zM0 7h2v1H0z" />
			<path className="mark-fighter" d="M6 4h3v3H6z" />
		</svg>
	);
}
