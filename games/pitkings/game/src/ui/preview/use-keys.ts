import { useEffect, useRef } from "react";

/** Run something for a key, by `KeyboardEvent.code`, for as long as the component is mounted. */
export function useKeys(actions: Record<string, () => void>): void {
	const latest = useRef(actions);
	latest.current = actions;
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			const action = latest.current[event.code];
			if (!action || event.ctrlKey || event.metaKey || event.altKey) return;
			event.preventDefault();
			action();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);
}
