import { useEffect, useState } from "react";
import type { Hero, Move } from "../../game/heroes/define";
import type { Showcase, ShowcaseOptions } from "../../game/preview/showcase";
import { shoveDistance, shoveSpeed } from "../../game/rules";
import type { Button, MoveKind } from "../../game/types";
import { percent } from "../../game/vocab";
import { usePolled } from "../use-polled";
import { Choice, OFF_ON, Row } from "./list";
import { useKeys } from "./use-keys";

const KINDS: MoveKind[] = ["tap", "hold", "b", "special"];
const KEYS: Record<Button, string> = { a: "J", b: "K", special: "E" };
const TOUCH: Record<Button, string> = { a: "A", b: "B", special: "S" };

const SPEEDS = [0.25, 0.5, 1].map((value) => ({ value, label: `${value}x` }));
const DAMAGES = [0, 50, 100].map((value) => ({ value: percent(value), label: `${value}%` }));

interface MovesTabProps {
	hero: Hero;
	showcase: Showcase;
	touch: boolean;
}

export function MovesTab({ hero, showcase, touch }: MovesTabProps) {
	const [selected, setSelected] = useState<MoveKind>("tap");
	const [options, setOptions] = useState(showcase.options);
	const change = (changes: Partial<ShowcaseOptions>) => setOptions({ ...options, ...changes });
	useEffect(() => showcase.configure(options), [showcase, options]);
	const isPlaying = usePolled(() => showcase.playing !== null, 100);

	const play = (kind: MoveKind) => {
		setSelected(kind);
		showcase.play(kind);
	};
	const choose = (by: 1 | -1) => {
		const next = KINDS.indexOf(selected) + by;
		setSelected(KINDS[(next + KINDS.length) % KINDS.length]);
	};
	useKeys({
		ArrowUp: () => choose(-1),
		ArrowDown: () => choose(1),
		Enter: () => play(selected),
		KeyR: () => showcase.reset(),
		Digit1: () => play("tap"),
		Digit2: () => play("hold"),
		Digit3: () => play("b"),
		Digit4: () => play("special"),
	});

	const move = hero.moves[selected];
	return (
		<>
			<div className="rows">
				{KINDS.map((kind) => {
					const { name, input } = hero.moves[kind];
					const button = (touch ? TOUCH : KEYS)[input.button];
					return (
						<Row
							key={kind}
							title={name}
							note={input.held ? `hold ${button}` : button}
							isSelected={kind === selected}
							onPick={() => play(kind)}
						/>
					);
				})}
			</div>
			<section className="facts">
				<p>{move.caption}</p>
				<dl>
					{factsOf(move, hero).map(([label, value]) => (
						<div key={label}>
							<dt>{label}</dt>
							<dd>{value}</dd>
						</div>
					))}
				</dl>
				<div className="actions">
					<button type="button" onClick={() => play(selected)}>
						{isPlaying ? "Play again" : "Play move"}
					</button>
					<button type="button" onClick={() => showcase.reset()}>
						Reset
					</button>
				</div>
			</section>
			<section className="options">
				<Choice
					label="Speed"
					options={SPEEDS}
					value={options.speed}
					onPick={(speed) => change({ speed })}
				/>
				<Choice
					label="Loop"
					options={OFF_ON}
					value={options.loops}
					onPick={(loops) => change({ loops })}
				/>
				<Choice
					label="Dummy"
					options={OFF_ON}
					value={options.hasDummy}
					onPick={(hasDummy) => change({ hasDummy })}
				/>
				<Choice
					label="Dummy damage"
					options={DAMAGES}
					value={options.dummyDamage}
					onPick={(dummyDamage) => change({ dummyDamage })}
				/>
				<Choice
					label="Real cooldowns"
					options={OFF_ON}
					value={options.hasLimits}
					onPick={(hasLimits) => change({ hasLimits })}
				/>
			</section>
			{!touch && (
				<p className="hints">
					WASD moves, up and down choose, Enter or 1 to 4 plays, R resets, V sprites, Tab leaves.
				</p>
			)}
		</>
	);
}

const rounded = (value: number, unit: string) => `${Number(value.toFixed(1))} ${unit}`;

/** The move's own numbers, straight from its file. */
function factsOf(move: Move, hero: Hero): [label: string, value: string][] {
	const { hit, hits = 1, cooldown, windUp } = move.tune;
	const flies = (damage: number) =>
		rounded(shoveDistance(shoveSpeed(hit, percent(damage), hero.body.weight)) * hits, "m");
	const isSuper = move === hero.moves.special;
	return [
		["Damage", hits > 1 ? `${hits} x ${hit.damage}%` : `${hit.damage}%`],
		["Range", rounded(move.range(move.tune), "m")],
		["Knockback at 0%", flies(0)],
		["Knockback at 100%", flies(100)],
		["Wind-up", windUp ? `${windUp} s` : "none"],
		["Cooldown", cooldown ? `${cooldown} s` : "none"],
		["Charge", isSuper ? "full meter" : "none"],
	];
}
