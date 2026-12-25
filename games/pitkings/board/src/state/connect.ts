import { parseItem } from "../model/parse-item";
import { requestCapabilities } from "../sync/capabilities";
import { isImageFile, prepareImage } from "../sync/prepare-image";
import {
	attachStore,
	commit,
	getBoard,
	isMeasured,
	receiveChanges,
	setBoard,
	useBoard,
} from "./board";
import { addImage } from "./item-actions";
import { loadView, saveView } from "./saved-view";
import { fitBoard } from "./view-actions";

const SLOW_CONNECTION_MS = 10_000;
const NOTICE_MS = 6000;
const VIEW_SAVE_DELAY_MS = 200;

let assets: Promise<ClaudeAssets | null> = Promise.resolve(null);
let noticeTimer = 0;

function warn(text: string): void {
	setBoard({ connection: { text, isWarning: true } });
}

function showNotice(notice: string): void {
	window.clearTimeout(noticeTimer);
	setBoard({ notice });
	noticeTimer = window.setTimeout(() => setBoard({ notice: null }), NOTICE_MS);
}

/** On a first visit, shows the whole board as soon as every card has been laid out. */
function fitWhenMeasured(): void {
	const stop = useBoard.subscribe((state) => {
		if (!(state.isLoaded && isMeasured(state))) return;
		stop();
		fitBoard({ isAnimated: false });
	});
}

function rememberView(): void {
	let timer = 0;
	useBoard.subscribe(({ view }, previous) => {
		if (view === previous.view) return;
		window.clearTimeout(timer);
		timer = window.setTimeout(() => saveView(view), VIEW_SAVE_DELAY_MS);
	});
	window.addEventListener("pagehide", () => saveView(getBoard().view));
}

/** Loads the board and keeps it in sync. Call once, when the page starts. */
export async function connectBoard(): Promise<void> {
	if (!loadView()) fitWhenMeasured();
	rememberView();

	const slowTimer = window.setTimeout(
		() => warn("can't reach the saved board yet…"),
		SLOW_CONNECTION_MS,
	);
	const capabilities = await requestCapabilities();
	const { store } = capabilities;
	assets = capabilities.assets;
	attachStore(store);
	store.subscribe({
		onChanges(changes, isSettled) {
			receiveChanges(changes);
			if (!isSettled) return;
			window.clearTimeout(slowTimer);
			const connection =
				store.kind === "hosted"
					? { text: "live", isWarning: false }
					: { text: "local only · not shared", isWarning: true };
			setBoard({ isLoaded: true, connection });
		},
		onError() {
			window.clearTimeout(slowTimer);
			warn("lost connection to the board");
		},
	});
}

/** Adds an image file to the middle of the screen. Files of other kinds are ignored. */
export async function importImage(file: File | undefined): Promise<void> {
	if (!(file && isImageFile(file))) return;
	const bitmap = await createImageBitmap(file).catch(() => null);
	if (!bitmap) return showNotice("couldn't read that image");
	try {
		const image = await prepareImage(bitmap, await assets);
		addImage(image, file.name.replace(/\.[a-z0-9]+$/i, ""));
		if ("src" in image.source) showNotice("image saved as a small preview");
	} catch (error) {
		showNotice(error instanceof Error ? error.message : "couldn't upload that image");
	}
}

declare global {
	interface Window {
		__board?: object;
	}
}

/** A handle for headless tests and the console, with the same shape as the first board's. */
export function exposeTestHandle(): void {
	const change = (id: string, next: unknown) => {
		const before = getBoard().items.get(id) ?? null;
		const after = next === null ? null : parseItem(next);
		if (before || after) commit([{ id, before, after }]);
	};
	window.__board = {
		get items() {
			return getBoard().items;
		},
		store: {
			put: (id: string, document: unknown) => change(id, document),
			patch: (id: string, fields: object) => change(id, { ...getBoard().items.get(id), ...fields }),
			del: (id: string) => change(id, null),
		},
		fit: () => fitBoard({ isAnimated: false }),
	};
}
