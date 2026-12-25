import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/fonts.css";
import "./styles/base.css";
import "./styles/menu.css";
import "./styles/hud.css";
import "./styles/practice.css";
import "./styles/settings.css";
import "./styles/touch.css";
import { App } from "./ui/app";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
	<StrictMode>
		<App />
	</StrictMode>,
);
