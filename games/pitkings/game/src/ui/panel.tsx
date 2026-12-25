import type { ReactNode } from "react";

interface PanelProps {
	/** Small label set into the top border, like a terminal box title. */
	title: string;
	hints: [key: string, action: string][];
	children: ReactNode;
}

/** A centred box over the arena, with a dim row of key hints along the bottom. */
export function Panel({ title, hints, children }: PanelProps) {
	return (
		<div className="overlay">
			<section className="panel" aria-label={title}>
				<span className="panel-title">{title}</span>
				{children}
				<footer className="hints">
					{hints.map(([key, action]) => (
						<span key={key}>
							<b>{key}</b> {action}
						</span>
					))}
				</footer>
			</section>
		</div>
	);
}
