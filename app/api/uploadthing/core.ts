import { auth } from "@clerk/nextjs/server";
import { revalidateTag } from "next/cache";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

const f = createUploadthing();

/** Runs before every upload. Signed-out visitors are refused. */
async function requireUser() {
	const { userId } = await auth();
	if (!userId) throw new UploadThingError("Unauthorized");
	return { userId };
}

export const ourFileRouter = {
	imageUploader: f({
		image: {
			maxFileSize: "1GB",
			maxFileCount: 1,
		},
	})
		.middleware(requireUser)
		.onUploadComplete(({ metadata }) => {
			return { uploadedBy: metadata.userId };
		}),

	boardImages: f({
		image: {
			maxFileSize: "16MB",
			maxFileCount: 10,
		},
	})
		.middleware(requireUser)
		.onUploadComplete(({ file }) => {
			revalidateTag("board-images", "minutes");
			return { url: file.ufsUrl, name: file.name };
		}),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
