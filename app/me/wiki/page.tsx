import { WikiArticle } from "@/components/wiki-article";
import { getWikiCategories } from "@/lib/wiki";

export default async function WikiPage() {
	const categories = await getWikiCategories();
	const firstArticle = categories.flatMap((category) => category.entries)[0];

	if (firstArticle) {
		return <WikiArticle slug={firstArticle.slug} />;
	}

	return (
		<main className="w-full max-w-3xl pr-8 pl-4 sm:pr-12 sm:pl-6 md:pr-16 md:pl-8 pt-(--shell-top) pb-10 md:pb-16">
			<h1 className="text-sm font-medium sm:text-base">Wiki</h1>
			<p className="mt-4 text-muted-foreground">No wiki articles are available yet.</p>
		</main>
	);
}
