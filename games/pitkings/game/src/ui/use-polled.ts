import { useEffect, useRef, useState } from "react";

/**
 * Sample something that changes every frame at a calmer rate, so the simulation never drives
 * React directly.
 */
export function usePolled<Value>(read: () => Value, everyMs: number): Value {
	const [value, setValue] = useState(read);
	const latestRead = useRef(read);
	latestRead.current = read;
	useEffect(() => {
		const timer = window.setInterval(() => setValue(latestRead.current()), everyMs);
		return () => window.clearInterval(timer);
	}, [everyMs]);
	return value;
}
