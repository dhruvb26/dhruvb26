import type { ReactNode } from "react";
import { useGameStore } from "./store";

interface PanelProps {
	/** Small label set into the top border, like a terminal box title. */
	title: string;
	/** Keyboard help. Touch screens leave it out: tapping needs no explaining. */
	keys: [key: string, action: string][];
	children: ReactNode;
}

/** A centred box over the arena, with a dim row of key hints along the bottom. */
export function Panel({ title, keys, children }: PanelProps) {
	const touch = useGameStore((state) => state.touch);
	return (
		<div className="overlay">
			<section className="panel" aria-label={title}>
				<span className="panel-title">{title}</span>
				{children}
				{!touch && (
					<footer className="hints">
						{keys.map(([key, action]) => (
							<span key={key}>
								<b>{key}</b> {action}
							</span>
						))}
					</footer>
				)}
			</section>
		</div>
	);
}
