import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Game } from "../../game/game";
import type { Hero } from "../../game/heroes/define";
import {
	STUDY_FINENESS,
	type Study,
	type StudyOptions,
	studiesOf,
} from "../../game/preview/studies";
import { usePolled } from "../use-polled";
import { Choice, OFF_ON, Row } from "./list";
import { useKeys } from "./use-keys";

interface SpritesTabProps {
	hero: Hero;
	game: Game;
	touch: boolean;
}

/** The list goes in the panel; the pictures take the place of the stage. */
export function SpritesTab({ hero, game, touch }: SpritesTabProps) {
	const art = usePolled(() => game.renderer?.art, 100);
	const studies = useMemo(() => (art ? studiesOf(hero, art) : []), [hero, art]);
	const [selected, setSelected] = useState(0);
	const [index, setIndex] = useState(0);
	const [isPlaying, setPlaying] = useState(true);
	const [onSand, setOnSand] = useState(false);
	const study = studies.at(selected);
	const slot = document.getElementById("sprite-list");

	useEffect(() => {
		game.isCovered = true;
		return () => {
			game.isCovered = false;
		};
	}, [game]);

	useEffect(() => {
		if (!(study && isPlaying)) return;
		const next = () => setIndex((current) => (current + 1) % study.count);
		const timer = window.setInterval(next, 1000 / study.rate);
		return () => window.clearInterval(timer);
	}, [study, isPlaying]);

	const pick = (next: number) => {
		setSelected((next + studies.length) % studies.length);
		setIndex(0);
	};
	const show = (frame: number) => {
		if (!study) return;
		setPlaying(false);
		setIndex((frame + study.count) % study.count);
	};
	useKeys({
		ArrowUp: () => pick(selected - 1),
		ArrowDown: () => pick(selected + 1),
		ArrowLeft: () => show(index - 1),
		ArrowRight: () => show(index + 1),
		Space: () => setPlaying(!isPlaying),
		Enter: () => setPlaying(!isPlaying),
	});

	if (!(study && slot)) return null;
	const list = (
		<>
			<div className="rows">
				{studies.map(({ title, count }, i) => (
					<Row
						key={title}
						title={title}
						note={count}
						isSelected={i === selected}
						onPick={() => pick(i)}
					/>
				))}
			</div>
			<section className="options">
				<Choice label="Play" options={OFF_ON} value={isPlaying} onPick={setPlaying} />
				<Choice label="Sand" options={OFF_ON} value={onSand} onPick={setOnSand} />
				<div className="actions">
					<button type="button" onClick={() => show(index - 1)}>
						Previous
					</button>
					<button type="button" onClick={() => show(index + 1)}>
						Next
					</button>
				</div>
			</section>
			{!touch && (
				<p className="hints">
					Up and down choose, left and right step through the frames, Space plays, V goes back to
					the moves.
				</p>
			)}
		</>
	);
	return (
		<main className="studio">
			{createPortal(list, slot)}
			<div className="pictures">
				{([0, 1] as const).map((outfit) => (
					<figure key={outfit}>
						<Picture study={study} index={index} slot={outfit} onSand={onSand} />
						<figcaption>{hero.outfits[outfit].name}</figcaption>
					</figure>
				))}
			</div>
			<p className="frame-name">
				{index + 1} / {study.count} {study.names?.[index]}
			</p>
			<div className="strip">
				{Array.from({ length: study.count }, (_, i) => (
					<button
						// biome-ignore lint/suspicious/noArrayIndexKey: a frame is its number
						key={`${study.title}-${i}`}
						type="button"
						aria-pressed={i === index}
						aria-label={`Frame ${i + 1}`}
						onClick={() => show(i)}
					>
						<Thumbnail study={study} index={i} />
					</button>
				))}
			</div>
		</main>
	);
}

function paint(canvas: HTMLCanvasElement, study: Study, options: StudyOptions): void {
	const context = canvas.getContext("2d");
	if (!context) return;
	context.setTransform(1, 0, 0, 1, 0, 0);
	context.clearRect(0, 0, canvas.width, canvas.height);
	context.setTransform(STUDY_FINENESS, 0, 0, STUDY_FINENESS, 0, 0);
	context.imageSmoothingEnabled = false;
	study.draw(context, options);
}

type PictureProps = { study: Study } & Omit<StudyOptions, "time">;

/** One frame as large as fits, at a whole number of screen pixels per art pixel. */
function Picture({ study, index, slot, onSand }: PictureProps) {
	const box = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const { width, height } = study;

	useEffect(() => {
		const element = box.current;
		if (!element) return;
		const fit = () => {
			if (!canvas.current) return;
			const pixelRatio = window.devicePixelRatio || 1;
			const { clientWidth, clientHeight } = element;
			const room = Math.min(clientWidth / width, clientHeight / height) * pixelRatio;
			const scale = Math.max(1, Math.floor(room)) / pixelRatio;
			canvas.current.style.width = `${width * scale}px`;
			canvas.current.style.height = `${height * scale}px`;
		};
		fit();
		const observer = new ResizeObserver(fit);
		observer.observe(element);
		return () => observer.disconnect();
	}, [width, height]);

	useEffect(() => {
		let request = 0;
		const draw = (now: number) => {
			request = requestAnimationFrame(draw);
			if (canvas.current) paint(canvas.current, study, { index, slot, onSand, time: now / 1000 });
		};
		request = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(request);
	}, [study, index, slot, onSand]);

	return (
		<div ref={box} className="picture">
			<canvas ref={canvas} width={width * STUDY_FINENESS} height={height * STUDY_FINENESS} />
		</div>
	);
}

function Thumbnail({ study, index }: { study: Study; index: number }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		if (canvas.current) paint(canvas.current, study, { index, slot: 0, time: 1, onSand: false });
	}, [study, index]);
	return (
		<canvas
			ref={canvas}
			width={study.width * STUDY_FINENESS}
			height={study.height * STUDY_FINENESS}
			style={{ width: study.width, height: study.height }}
		/>
	);
}
