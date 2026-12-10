import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { HIDDEN_WIKI_SLUGS } from "../lib/wiki-hidden";

const SOURCE = path.join(os.homedir(), "Documents", "Vault", "wiki");
const DEST = path.join(process.cwd(), "content", "wiki");

if (!fs.existsSync(SOURCE)) {
	// biome-ignore lint/suspicious/noConsole: CLI script
	console.warn(`[sync-wiki] source not found at ${SOURCE}, skipping`);
	process.exit(0);
}

let files: string[];
try {
	files = fs.readdirSync(SOURCE);
} catch (err) {
	const code = (err as NodeJS.ErrnoException).code ?? "unknown error";
	// biome-ignore lint/suspicious/noConsole: CLI script
	console.error(
		`[sync-wiki] cannot read ${SOURCE} (${code}). Grant Full Disk Access to Cursor/your terminal and rerun the build.`,
	);
	process.exit(1);
}

fs.mkdirSync(DEST, { recursive: true });

for (const existing of fs.readdirSync(DEST)) {
	fs.rmSync(path.join(DEST, existing), { recursive: true });
}

let count = 0;

for (const file of files) {
	const src = path.join(SOURCE, file);
	if (!fs.statSync(src).isFile()) continue;
	if (HIDDEN_WIKI_SLUGS.has(file.replace(/\.md$/, ""))) continue;
	fs.copyFileSync(src, path.join(DEST, file));
	count++;
}

// biome-ignore lint/suspicious/noConsole: CLI script
console.log(`[sync-wiki] synced ${count} files from ${SOURCE} → ${DEST}`);
