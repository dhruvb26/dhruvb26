import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { auth } from "@clerk/nextjs/server";
import { cacheLife } from "next/cache";
import { getAppId } from "@/lib/board";
import { listReferenceFiles, referenceFileName } from "@/lib/reference-files";

async function getPhotoUrls() {
	"use cache";
	cacheLife("minutes");
	const appId = getAppId();
	const files = await listReferenceFiles();
	// Newest last, so a replaced photo wins over an older copy.
	files.sort((a, b) => a.uploadedAt - b.uploadedAt);
	return Object.fromEntries(
		files.map(({ name, key }) => [name, `https://${appId}.ufs.sh/f/${key}`]),
	);
}

const PRIVATE_CACHE = "private, max-age=300";

/**
 * Serves the board's personal photos from UploadThing to signed-in visitors. The bytes pass through
 * here so the public UploadThing address never reaches the page. Local development reads the
 * originals in `private/`, which git ignores.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
	const { name } = await params;
	const { userId } = await auth();
	if (!userId) return new Response(null, { status: 404 });

	if (process.env.NODE_ENV === "development") {
		if (!/^[a-z]+$/.test(name)) return new Response(null, { status: 404 });
		try {
			const file = await readFile(
				join(process.cwd(), "app/lab/references/private", `${name}.webp`),
			);
			return new Response(new Uint8Array(file), {
				headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-cache" },
			});
		} catch {
			return new Response(null, { status: 404 });
		}
	}

	const url = new Map(Object.entries(await getPhotoUrls())).get(referenceFileName(name));
	if (!url) return new Response(null, { status: 404 });

	const photo = await fetch(url);
	if (!photo.ok) return new Response(null, { status: 502 });
	return new Response(photo.body, {
		headers: { "Content-Type": "image/webp", "Cache-Control": PRIVATE_CACHE },
	});
}
