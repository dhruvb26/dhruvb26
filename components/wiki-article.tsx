import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { getWikiArticle, getWikiSlugs, processWikiLinks } from "@/lib/wiki";

export async function WikiArticle({ slug }: { slug: string }) {
	const [article, slugs] = await Promise.all([getWikiArticle(slug), getWikiSlugs()]);
	if (!article) notFound();

	return (
		<main className="w-full max-w-3xl pr-8 pl-4 sm:pr-12 sm:pl-6 md:pr-16 md:pl-8 pt-(--shell-top) pb-10 md:pb-16">
			<h1 className="mb-10 text-sm font-medium sm:text-base">{article.title}</h1>
			<Markdown variant="wiki">{processWikiLinks(article.body, new Set(slugs))}</Markdown>
		</main>
	);
}
