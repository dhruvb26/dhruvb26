import { UTApi } from "uploadthing/server";

const PAGE = 500;

/**
 * No file extension on purpose: the Board page and its public list only pick up names that end in
 * an image extension, so these photos and their addresses stay out of both.
 */
export const referenceFileName = (name: string) => `lab-reference-${name}`;

/** Every uploaded photo that belongs to the references canvas. */
export async function listReferenceFiles() {
	const utapi = new UTApi();
	const found: { name: string; key: string; uploadedAt: number }[] = [];
	for (let offset = 0; ; offset += PAGE) {
		const { files, hasMore } = await utapi.listFiles({ limit: PAGE, offset });
		for (const { name, key, uploadedAt, status } of files) {
			if (status === "Uploaded" && name.startsWith(referenceFileName(""))) {
				found.push({ name, key, uploadedAt });
			}
		}
		if (!hasMore) return found;
	}
}
