/**
 * Uploads the board photos in app/lab/references/private to UploadThing, replacing older copies.
 * Run with `bun scripts/upload-references.ts`, or add names to upload only those photos.
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { UTApi } from "uploadthing/server";
import { listReferenceFiles, referenceFileName } from "../lib/reference-files";

const FOLDER = join(process.cwd(), "app/lab/references/private");
const only = new Set(process.argv.slice(2));

const names = (await readdir(FOLDER))
	.filter((file) => file.endsWith(".webp"))
	.map((file) => file.replace(".webp", ""))
	.filter((name) => only.size === 0 || only.has(name));

const old = await listReferenceFiles();
const utapi = new UTApi();

for (const name of names) {
	const bytes = await readFile(join(FOLDER, `${name}.webp`));
	const { error } = await utapi.uploadFiles(
		new File([new Uint8Array(bytes)], referenceFileName(name), { type: "image/webp" }),
	);
	if (error) throw new Error(`Could not upload ${name}: ${error.message}`);
	const replaced = old.filter((file) => file.name === referenceFileName(name));
	if (replaced.length > 0) await utapi.deleteFiles(replaced.map(({ key }) => key));
	console.log(`uploaded ${name}`);
}
