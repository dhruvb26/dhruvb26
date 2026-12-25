import { type ChangeEvent, useEffect, useRef } from "react";
import { attachKeyboardInput } from "./canvas/keyboard-input";
import { Minimap } from "./canvas/minimap";
import { Stage } from "./canvas/stage";
import { setBoard } from "./state/board";
import { importImage } from "./state/connect";
import { ContextBar } from "./ui/context-bar";
import { Header } from "./ui/header";
import { EmptyState, Help } from "./ui/help";
import { Toolbar } from "./ui/toolbar";
import { ZoomControls } from "./ui/zoom-controls";

export function App() {
	const imageInput = useRef<HTMLInputElement>(null);
	const openImagePicker = () => imageInput.current?.click();

	useEffect(() => attachKeyboardInput(() => imageInput.current?.click()), []);
	useEffect(() => {
		const onResize = () => setBoard({ screen: { w: window.innerWidth, h: window.innerHeight } });
		window.addEventListener("resize", onResize);
		return () => window.removeEventListener("resize", onResize);
	}, []);

	const onImageChosen = ({ currentTarget }: ChangeEvent<HTMLInputElement>) => {
		importImage(currentTarget.files?.[0]);
		// Lets the same file be chosen twice in a row.
		currentTarget.value = "";
	};

	return (
		<>
			<Stage />
			<EmptyState />
			<Header />
			<Help />
			<Minimap />
			<ZoomControls />
			<Toolbar onAddImage={openImagePicker} />
			<ContextBar />
			<input
				ref={imageInput}
				type="file"
				accept="image/png,image/jpeg,image/webp,image/gif"
				hidden
				onChange={onImageChosen}
			/>
		</>
	);
}
