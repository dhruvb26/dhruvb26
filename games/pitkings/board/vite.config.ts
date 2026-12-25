import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const CAPABILITIES = ["db", "assets"];

/**
 * The host reads the built script to find out what the board needs, looking for the exact text
 * `window.claude.use("db")`. The minifier rewrites those quotes to backticks, so put them back, and
 * fail the build if a call has gone missing: the board would silently stop saving.
 */
function keepCapabilityCalls(): Plugin {
	return {
		name: "keep-capability-calls",
		enforce: "post",
		generateBundle(_, bundle) {
			const chunks = Object.values(bundle).filter((file) => file.type === "chunk");
			for (const chunk of chunks) {
				chunk.code = chunk.code.replace(
					/window\.claude\.use\(`(\w+)`\)/g,
					'window.claude.use("$1")',
				);
			}
			for (const name of CAPABILITIES) {
				const call = `window.claude.use("${name}")`;
				if (!chunks.some(({ code }) => code.includes(call))) this.error(`${call} is missing`);
			}
		},
	};
}

// `base: "./"` keeps every asset path relative, so the built folder works from any URL.
export default defineConfig({
	base: "./",
	plugins: [react(), keepCapabilityCalls()],
	build: { target: "es2022", assetsInlineLimit: 0 },
});
