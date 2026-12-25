import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// `base: "./"` keeps every asset path relative, so the built folder works from any URL.
export default defineConfig({
	base: "./",
	plugins: [react()],
	build: { target: "es2022", assetsInlineLimit: 0 },
});
