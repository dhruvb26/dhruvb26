import { useCallback, useEffect, useState } from "react";

const isAsked = () => new URLSearchParams(window.location.search).has("preview");

/** The same address with or without `?preview`. */
function addressFor(isPreview: boolean): string {
	const params = new URLSearchParams(window.location.search);
	params.delete("preview");
	const rest = params.toString();
	const search = [isPreview && "preview", rest].filter(Boolean).join("&");
	return `${window.location.pathname}${search && `?${search}`}`;
}

/** Whether the character preview is open. The address and the Back button follow along. */
export function usePreviewMode(): [boolean, (isPreview: boolean) => void] {
	const [isPreview, setPreview] = useState(isAsked);

	const change = useCallback((next: boolean) => {
		try {
			window.history.pushState(null, "", addressFor(next));
		} catch {
			// An embedded page may not be allowed to change its address; the mode still switches.
		}
		setPreview(next);
	}, []);

	useEffect(() => {
		const onBack = () => setPreview(isAsked());
		const onKey = (event: KeyboardEvent) => {
			const { code, repeat, ctrlKey, metaKey, altKey } = event;
			if (repeat || ctrlKey || metaKey || altKey) return;
			const toggles = code === "Tab" || code === "KeyP";
			if (!(toggles || (code === "Escape" && isPreview))) return;
			event.preventDefault();
			change(!isPreview);
		};
		window.addEventListener("popstate", onBack);
		window.addEventListener("keydown", onKey);
		return () => {
			window.removeEventListener("popstate", onBack);
			window.removeEventListener("keydown", onKey);
		};
	}, [isPreview, change]);

	return [isPreview, change];
}
