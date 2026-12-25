import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import { connectBoard, exposeTestHandle } from "./state/connect";
import "./styles/base.css";
import "./styles/canvas.css";
import "./styles/ui.css";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

createRoot(root).render(
	<StrictMode>
		<App />
	</StrictMode>,
);
exposeTestHandle();
connectBoard();
