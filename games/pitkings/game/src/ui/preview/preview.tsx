import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Game } from "../../game/game";
import { Showcase } from "../../game/preview/showcase";
import { HEROES } from "../../game/registry";
import type { Insets } from "../../game/render/view";
import "../../styles/preview.css";
import { TouchControls } from "../touch-controls";
import { MovesTab } from "./moves-tab";
import { SpritesTab } from "./sprites-tab";
import { useKeys } from "./use-keys";

const NARROW = "(max-width: 700px) and (orientation: portrait)";
/** On a phone the thumbs cover this much more of the scene, in CSS pixels. */
const THUMBS = 150;

interface PreviewProps {
	game: Game;
	touch: boolean;
	onLeave: () => void;
}

/** One hero by itself: play it freely, watch its moves, and look at its art. */
export function Preview({ game, touch, onLeave }: PreviewProps) {
	const [hero] = HEROES;
	const [showcase] = useState(() => new Showcase(hero, game.world.time));
	const [tab, setTab] = useState<"moves" | "sprites">("moves");
	const [isOpen, setOpen] = useState(true);
	const panel = useRef<HTMLElement>(null);
	const covered = useCovered(panel);
	const isSheet = covered.bottom > 0;
	/** On a phone the thumbs need the room of the sheet, so it is one or the other. */
	const hasThumbs = touch && tab === "moves" && !(isSheet && isOpen);

	useEffect(() => {
		game.setScene(showcase);
		game.controls.arrowsSteer = false;
		return () => {
			game.setScene(null);
			game.controls.arrowsSteer = true;
			game.setInsets({ left: 0, bottom: 0 });
		};
	}, [game, showcase]);
	useEffect(() => {
		const { left, bottom } = covered;
		game.setInsets({ left, bottom: bottom + (isSheet && hasThumbs ? THUMBS : 0) });
	}, [game, covered, isSheet, hasThumbs]);
	useEffect(() => {
		// Pressing a button never takes the focus, so Enter always means "play".
		const keepFocus = (event: MouseEvent) => event.preventDefault();
		window.addEventListener("mousedown", keepFocus);
		return () => window.removeEventListener("mousedown", keepFocus);
	}, []);
	useKeys({ KeyV: () => setTab(tab === "moves" ? "sprites" : "moves") });

	return (
		<>
			<div className="preview" data-open={isOpen}>
				<aside ref={panel} className="panel">
					<header className="panel-head">
						<h1>{hero.name}</h1>
						<button type="button" className="sheet-toggle" onClick={() => setOpen(!isOpen)}>
							{isOpen ? "Hide" : "Moves"}
						</button>
						<button type="button" onClick={onLeave}>
							Match
						</button>
					</header>
					<div className="panel-body">
						<nav className="tabs">
							<button type="button" aria-pressed={tab === "moves"} onClick={() => setTab("moves")}>
								Moves
							</button>
							<button
								type="button"
								aria-pressed={tab === "sprites"}
								onClick={() => setTab("sprites")}
							>
								Sprites
							</button>
						</nav>
						{tab === "moves" && <MovesTab hero={hero} showcase={showcase} touch={touch} />}
						<div id="sprite-list" />
					</div>
				</aside>
				{tab === "sprites" && <SpritesTab hero={hero} game={game} touch={touch} />}
			</div>
			{hasThumbs && <TouchControls game={game} covered={covered} />}
		</>
	);
}

/** How much of the stage the panel hides: the left side, or the bottom when it is a sheet. */
function useCovered(panel: React.RefObject<HTMLElement | null>): Insets {
	const [covered, setCovered] = useState<Insets>({ left: 0, bottom: 0 });
	useLayoutEffect(() => {
		const element = panel.current;
		if (!element) return;
		const measure = () => {
			const { width, height } = element.getBoundingClientRect();
			const isSheet = window.matchMedia(NARROW).matches;
			setCovered(isSheet ? { left: 0, bottom: height } : { left: width, bottom: 0 });
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		window.addEventListener("resize", measure);
		return () => {
			observer.disconnect();
			window.removeEventListener("resize", measure);
		};
	}, [panel]);
	return covered;
}
