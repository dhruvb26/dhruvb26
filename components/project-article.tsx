import { cacheLife } from "next/cache";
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
			<main className="w-full max-w-3xl pr-8 pl-4 sm:pr-12 sm:pl-6 md:pr-16 md:pl-8 pt-(--shell-top) pb-10 md:pb-16">
				<h1 className="text-sm font-medium sm:text-base">{metadata.title}</h1>
				<p className="mt-2 mb-10 text-sm leading-relaxed text-muted-foreground">
					{metadata.description}
				</p>
				<ResearchMarkdown>{source}</ResearchMarkdown>
			</main>
		</PdfSplitView>
	);
}
