import { isOpenMark } from "../model/items";
import { useBoard } from "../state/board";
import { LogoIcon } from "./icons";

const BOARD_NAME = "pitkings";

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export function Header() {
	const itemCount = useBoard((s) => s.items.size);
	const openCount = useBoard((s) => [...s.items.values()].filter(isOpenMark).length);
	return (
		<header className="panel header">
			<div className="logo">
				<LogoIcon />
			</div>
			<h1>{BOARD_NAME}</h1>
			<span className="counts">
				{count(itemCount, "item")} · {count(openCount, "open mark")}
			</span>
			<StatusBadge />
		</header>
	);
}

function StatusBadge() {
	const connection = useBoard((s) => s.connection);
	const problem = useBoard((s) => s.saveError ?? s.notice);
	const isWarning = problem !== null || connection.isWarning;
	return (
		<output className={isWarning ? "status is-warning" : "status"}>
			{problem ?? connection.text}
		</output>
	);
}
