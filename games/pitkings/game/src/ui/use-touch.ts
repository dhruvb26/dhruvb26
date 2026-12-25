import { useEffect, useState } from "react";

/** Whether to show on-screen controls: on touch devices, or anywhere from the first touch. */
export function useTouch(): boolean {
	const [touch, setTouch] = useState(() => window.matchMedia("(pointer: coarse)").matches);
	useEffect(() => {
		const onTouch = () => setTouch(true);
		window.addEventListener("touchstart", onTouch, { once: true });
		return () => window.removeEventListener("touchstart", onTouch);
	}, []);
	return touch;
}
