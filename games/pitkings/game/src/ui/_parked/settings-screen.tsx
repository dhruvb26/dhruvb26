import { useEffect, useRef, useState } from "react";
import { useSettings } from "../../settings";
import { SettingControl } from "./setting-control";
import { ALL_ROWS, GROUPS, nudged, type SettingRow } from "./setting-rows";
import { SettingsPreview } from "./settings-preview";
import { useGameStore } from "./store";

const MOVES: Record<string, number> = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 };
const CHANGES: Record<string, -1 | 1> = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
const CONFIRM = ["Enter", "NumpadEnter", "Space"];

export function SettingsScreen() {
	const { touch, closeSettings } = useGameStore();
	const settings = useSettings();
	const [selected, setSelected] = useState<SettingRow>(ALL_ROWS[0]);
	const nudge = (row: SettingRow, by: -1 | 1, wrap = false) =>
		settings.change(nudged(row, settings, by, wrap));

	const onKey = useRef<(event: KeyboardEvent) => void>(() => undefined);
	onKey.current = (event) => {
		const { code } = event;
		const isKnown = code in MOVES || code in CHANGES || CONFIRM.includes(code);
		if (isKnown) event.preventDefault();
		if (code in MOVES) {
			const next = ALL_ROWS.indexOf(selected) + MOVES[code] + ALL_ROWS.length;
			const row = ALL_ROWS[next % ALL_ROWS.length];
			setSelected(row);
			document.querySelector(`[data-id="${row.id}"]`)?.scrollIntoView({ block: "nearest" });
		}
		if (code in CHANGES) nudge(selected, CHANGES[code]);
		if (event.repeat) return;
		if (CONFIRM.includes(code)) nudge(selected, 1, true);
		if (code === "KeyR") settings.reset();
		if (code === "Escape") closeSettings();
	};
	useEffect(() => {
		const listener = (event: KeyboardEvent) => onKey.current(event);
		window.addEventListener("keydown", listener);
		return () => window.removeEventListener("keydown", listener);
	}, []);

	return (
		<main className="settings">
			<header className="settings-top">
				<p>
					&gt; rimfall / <strong>settings</strong>
				</p>
				<p className="settings-version">v0.1 · saved on this device</p>
			</header>
			<div className="settings-body">
				<div className="settings-list">
					<h1>Settings</h1>
					{GROUPS.map(({ title, rows }) => (
						<section key={title}>
							<h2>{title}</h2>
							{rows.map((row) => (
								// biome-ignore lint/a11y/noStaticElementInteractions: only moves the highlight; the control inside is what gets operated
								<div
									key={row.id}
									className="setting"
									data-id={row.id}
									data-selected={row === selected || undefined}
									onPointerMove={() => setSelected(row)}
									onPointerDown={() => setSelected(row)}
									onFocus={() => setSelected(row)}
								>
									<SettingControl row={row} settings={settings} nudge={nudge} />
								</div>
							))}
						</section>
					))}
				</div>
				<SettingsPreview about={selected.about} />
			</div>
			<footer className="settings-keys">
				{touch ? (
					<>
						<button type="button" className="button" data-primary onClick={closeSettings}>
							Back
						</button>
						<button type="button" className="button" onClick={settings.reset}>
							Reset to defaults
						</button>
					</>
				) : (
					<>
						<Key name="↑↓" action="choose" />
						<Key name="←→" action="change" />
						<Key name="r" action="reset" />
						<Key name="esc" action="back" />
					</>
				)}
			</footer>
		</main>
	);
}

const Key = ({ name, action }: { name: string; action: string }) => (
	<span>
		<b>{name}</b> {action}
	</span>
);
