"use client";

import { Show } from "@clerk/nextjs";
import { Canvas } from "./canvas";
import { links, references } from "./registry";

export default function ReferencesPage() {
	return (
		<Show when="signed-in" fallback={null}>
			<Canvas items={references} links={links} label="Vision board references" />
		</Show>
	);
}
