import { auth } from "@clerk/nextjs/server";
import { revalidateTag } from "next/cache";
import { UTApi } from "uploadthing/server";

const utapi = new UTApi();

export async function POST(req: Request) {
	const { userId } = await auth();
	if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

	const { key } = await req.json();
	if (!key || typeof key !== "string") {
		return Response.json({ error: "Missing key" }, { status: 400 });
	}

	await utapi.deleteFiles(key);
	revalidateTag("board-images", "minutes");
	return Response.json({ success: true });
}
