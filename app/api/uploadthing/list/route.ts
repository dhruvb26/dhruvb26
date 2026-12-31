import { auth } from "@clerk/nextjs/server";
import { getBoardImages } from "@/lib/board";

export async function GET() {
	const { userId } = await auth();
	if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

	const images = await getBoardImages();
	return Response.json(images);
}
