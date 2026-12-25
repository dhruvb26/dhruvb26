import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./styles/fonts.css";
import "./styles/base.css";
import "./styles/touch.css";
import { App } from "./ui/app";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

/** The old menus and status bar are parked: `?ui=1` brings them back, nothing else loads them. */
const Interface = lazy(() => import("./ui/_parked/interface"));
const wantsInterface = new URLSearchParams(window.location.search).get("ui") === "1";

createRoot(root).render(
	<StrictMode>
		<Suspense>{wantsInterface ? <Interface /> : <App />}</Suspense>
	</StrictMode>,
);
