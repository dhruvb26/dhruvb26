import { ArticleMain } from "@/components/article-main";
import { WikiArticle } from "@/components/wiki-article";
import { getWikiCategories } from "@/lib/wiki";

export default async function WikiPage() {
	const categories = await getWikiCategories();
	const firstArticle = categories.flatMap((category) => category.entries)[0];

	if (firstArticle) {
		return <WikiArticle slug={firstArticle.slug} />;
	}

	return (
		<ArticleMain>
			<h1 className="text-sm font-medium sm:text-base">Wiki</h1>
			<p className="mt-4 text-muted-foreground">No wiki articles are available yet.</p>
		</ArticleMain>
	);
}
