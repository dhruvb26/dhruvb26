import { useState } from "react";
import { CHARACTERS } from "../game/rules";
import type { Character, CharacterId } from "../game/types";
import { useGameStore } from "../store";
import { FighterPreview } from "./fighter-preview";
import { MenuList } from "./menu-list";
import { Meter } from "./meter";
import { Panel } from "./panel";

const ITEMS = Object.values(CHARACTERS).map(({ id, name, role }) => ({
	id,
	label: name,
	detail: role,
}));

export function FighterSelect() {
	const { player, practice, touch, startMatch, goToStart } = useGameStore();
	const [shown, setShown] = useState<CharacterId>(player);
	return (
		<Panel
			title={practice ? "Practice / choose a fighter" : "Fight / choose a fighter"}
			hints={
				touch
					? [["tap", "a fighter to look, again to start"]]
					: [
							["↑↓", "choose"],
							["enter", "start"],
							["esc", "back"],
						]
			}
		>
			<MenuList
				label="Fighters"
				items={ITEMS}
				initial={player}
				onHighlight={setShown}
				onChoose={startMatch}
				onBack={goToStart}
				confirmTwice={touch}
			/>
			<FighterDetails character={CHARACTERS[shown]} />
			{touch && (
				<div className="actions">
					<button type="button" className="button" onClick={goToStart}>
						Back
					</button>
					<button type="button" className="button" data-primary onClick={() => startMatch(shown)}>
						Start
					</button>
				</div>
			)}
		</Panel>
	);
}

function FighterDetails({ character }: { character: Character }) {
	const { id, speed, weight, moveList } = character;
	return (
		<div className="details">
			<figure>
				<FighterPreview fighter={id} />
				<figcaption>
					<span>Speed</span>
					<Meter amount={speed / 8} blocks={8} />
					<span>Weight</span>
					<Meter amount={weight / 1.6} blocks={8} />
				</figcaption>
			</figure>
			<dl className="moves">
				{moveList.map(([button, move, effect]) => (
					<div key={move}>
						<dt>{button}</dt>
						<dd>
							<b>{move}</b> {effect}
						</dd>
					</div>
				))}
			</dl>
		</div>
	);
}
