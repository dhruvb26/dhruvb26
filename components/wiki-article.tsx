import { notFound } from "next/navigation";
import { ArticleMain } from "@/components/article-main";
import { Markdown } from "@/components/markdown";
import { getWikiArticle, getWikiTitles, processWikiLinks } from "@/lib/wiki";

export async function WikiArticle({ slug }: { slug: string }) {
	const [article, titles] = await Promise.all([getWikiArticle(slug), getWikiTitles()]);
	if (!article) notFound();

	return (
		<ArticleMain>
			<h1 className="mb-10 text-sm font-medium text-heading sm:text-base">{article.title}</h1>
			<Markdown variant="wiki">{processWikiLinks(article.body, titles)}</Markdown>
		</ArticleMain>
	);
}
