import { cacheLife } from "next/cache";
import { ArticleMain } from "@/components/article-main";
import { PdfSplitView } from "@/components/pdf-viewer";
import { ResearchMarkdown } from "@/components/research-markdown";
import { getResearchDocument, getResearchMetadata, type ResearchSlug } from "@/lib/research";

export async function ProjectArticle({ slug }: { slug: ResearchSlug }) {
	"use cache";
	cacheLife("days");

	const metadata = getResearchMetadata(slug);
	const source = await getResearchDocument(slug);

	return (
		<PdfSplitView>
			<ArticleMain>
				<h1 className="text-sm font-medium text-heading sm:text-base">{metadata.title}</h1>
				<p className="mt-2 mb-10 text-sm leading-relaxed text-muted-foreground">
					{metadata.description}
				</p>
				<ResearchMarkdown>{source}</ResearchMarkdown>
			</ArticleMain>
		</PdfSplitView>
	);
}
