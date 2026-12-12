import fs from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import { KnowledgeLayout } from "@/components/knowledge-layout";
import { Markdown } from "@/components/markdown";

async function Bio() {
	"use cache";
	cacheLife("days");

	const raw = await fs.readFile(path.join(process.cwd(), "content/home.md"), "utf-8");

	return (
		<main className="w-full max-w-3xl pr-8 pl-4 sm:pr-12 sm:pl-6 md:pr-16 md:pl-8 pt-(--shell-top) pb-10 md:pb-16">
			<h1 className="sr-only">Bio</h1>
			<Markdown className="font-medium [&_p]:text-sm [&_p]:leading-relaxed sm:[&_p]:text-base [&>div]:text-sm sm:[&>div]:text-base">
				{raw.replace(/^#\s+.+\n+/, "")}
			</Markdown>
		</main>
	);
}

export default function Home() {
	return (
		<KnowledgeLayout>
			<Bio />
		</KnowledgeLayout>
	);
}
