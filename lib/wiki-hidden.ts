// Wiki articles excluded from the site. Their files are skipped during sync and
// any references to them are stripped from other articles.
export const HIDDEN_WIKI_SLUGS: ReadonlySet<string> = new Set([
	"shaders-and-gpu-programming",
	"context-engineering",
	"constitutional-classifiers",
	"project-glasswing",
	"cursor-composer-2",
	"llm-quantization",
	"deep-focus-and-productivity",
	"identity-and-life-design",
	"self-competition-and-entrepreneurship",
]);
