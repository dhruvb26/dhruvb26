import fs from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import { HIDDEN_WIKI_SLUGS } from "@/lib/wiki-hidden";

const WIKI_DIR = path.join(process.cwd(), "content", "wiki");

export interface WikiEntry {
	slug: string;
	title: string;
	description: string;
}

export interface WikiCategory {
	name: string;
	entries: WikiEntry[];
}

interface Frontmatter {
	title?: string;
	tags?: string[];
}

function slugToTitle(slug: string): string {
	return slug
		.split("-")
		.map((w) => w.charAt(0).toUpperCase() + w.slice(1))
		.join(" ");
}

function parseFrontmatter(raw: string): { frontmatter: Frontmatter; body: string } {
	if (!raw.startsWith("---")) return { frontmatter: {}, body: raw };

	const end = raw.indexOf("---", 3);
	if (end === -1) return { frontmatter: {}, body: raw };

	const yaml = raw.slice(3, end).trim();
	const body = raw.slice(end + 3).replace(/^\n+/, "");

	const titleMatch = yaml.match(/^title:\s*(.+)/m);
	const frontmatter: Frontmatter = {
		title: titleMatch?.[1]?.trim(),
	};

	return { frontmatter, body };
}

function referencesHiddenSlug(text: string): boolean {
	for (const match of text.matchAll(/\[\[([^|\]]+?)(?:\|[^\]]+)?\]\]/g)) {
		if (HIDDEN_WIKI_SLUGS.has(match[1].trim())) return true;
	}
	return false;
}

/** Drops list items and sentences that link to hidden articles, then any heading left empty. */
function stripHiddenReferences(body: string): string {
	const lines = body
		.split("\n")
		.filter((line) => !(/^\s*(?:[-*+]|\d+\.)\s/.test(line) && referencesHiddenSlug(line)))
		.map((line) =>
			referencesHiddenSlug(line)
				? line
						.split(/(?<=[.!?])\s+/)
						.filter((sentence) => !referencesHiddenSlug(sentence))
						.join(" ")
				: line,
		);

	const result: string[] = [];
	for (let i = 0; i < lines.length; i++) {
		const heading = lines[i].match(/^(#{1,6})\s/);
		if (heading) {
			let next = i + 1;
			while (next < lines.length && lines[next].trim() === "") next++;
			const nextHeading = lines[next]?.match(/^(#{1,6})\s/);
			const isEmpty =
				next >= lines.length || (nextHeading && nextHeading[1].length <= heading[1].length);
			if (isEmpty) continue;
		}
		result.push(lines[i]);
	}
	return result.join("\n").replace(/\n{3,}/g, "\n\n");
}

async function readArticleTitle(slug: string): Promise<string> {
	try {
		const raw = await fs.readFile(path.join(WIKI_DIR, `${slug}.md`), "utf-8");
		const { frontmatter, body } = parseFrontmatter(raw);
		if (frontmatter.title) return frontmatter.title;
		const match = body.match(/^# (.+)/m);
		return match ? match[1] : slugToTitle(slug);
	} catch {
		return slugToTitle(slug);
	}
}

export async function getWikiCategories(): Promise<WikiCategory[]> {
	"use cache";
	cacheLife("max");
	cacheTag("wiki");

	let raw: string;
	try {
		raw = await fs.readFile(path.join(WIKI_DIR, "INDEX.md"), "utf-8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
		throw error;
	}
	const categories: WikiCategory[] = [];
	let current: WikiCategory | null = null;

	const lines = raw.split("\n");
	const entries: { category: WikiCategory; slug: string; description: string }[] = [];

	for (const line of lines) {
		const h2 = line.match(/^## (.+)/);
		if (h2) {
			current = { name: h2[1], entries: [] };
			categories.push(current);
			continue;
		}
		const entry = line.match(/^- \[\[(.+?)\]\]\s*[-–—]\s*(.+)/);
		if (entry && current && !HIDDEN_WIKI_SLUGS.has(entry[1])) {
			entries.push({ category: current, slug: entry[1], description: entry[2] });
		}
	}

	const titles = await Promise.all(entries.map((e) => readArticleTitle(e.slug)));
	for (let i = 0; i < entries.length; i++) {
		entries[i].category.entries.push({
			slug: entries[i].slug,
			title: titles[i],
			description: entries[i].description,
		});
	}

	return categories.filter((category) => category.entries.length > 0);
}

export async function getWikiArticleExcerpt(slug: string): Promise<string> {
	"use cache";
	cacheLife("max");
	cacheTag("wiki");

	if (HIDDEN_WIKI_SLUGS.has(slug)) return "";
	try {
		const raw = await fs.readFile(path.join(WIKI_DIR, `${slug}.md`), "utf-8");
		const { body } = parseFrontmatter(raw);
		const withoutTitle = stripHiddenReferences(body).replace(/^# .+\n+/, "");
		const firstParagraph = withoutTitle.split(/\n\n/)[0]?.trim() ?? "";
		return firstParagraph
			.replace(/\[\[([^|\]]+?)(?:\|([^\]]+))?\]\]/g, (_, slugPart: string, alias?: string) => {
				const slug = slugPart.trim();
				return alias?.trim() ?? slug;
			})
			.replace(/[*_]/g, "");
	} catch {
		return "";
	}
}

export async function getWikiArticle(
	slug: string,
): Promise<{ title: string; body: string } | null> {
	"use cache";
	cacheLife("max");
	cacheTag("wiki");

	const safeName = slug.replace(/[^a-z0-9-]/g, "");
	if (HIDDEN_WIKI_SLUGS.has(safeName)) return null;
	try {
		const raw = await fs.readFile(path.join(WIKI_DIR, `${safeName}.md`), "utf-8");
		const { frontmatter, body } = parseFrontmatter(raw);

		const titleMatch = body.match(/^# (.+)/m);
		const title = frontmatter.title ?? titleMatch?.[1] ?? slugToTitle(slug);
		const content = stripHiddenReferences(body.replace(/^# .+\n+/, ""));

		return { title, body: content };
	} catch {
		return null;
	}
}

export async function getWikiSlugs(): Promise<string[]> {
	"use cache";
	cacheLife("max");
	cacheTag("wiki");

	let files: string[];
	try {
		files = await fs.readdir(WIKI_DIR);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
		throw error;
	}
	return files
		.filter((f) => f.endsWith(".md") && f !== "INDEX.md")
		.map((f) => f.replace(/\.md$/, ""))
		.filter((slug) => !HIDDEN_WIKI_SLUGS.has(slug));
}

export async function getWikiTitles(): Promise<Record<string, string>> {
	"use cache";
	cacheLife("max");
	cacheTag("wiki");

	const slugs = await getWikiSlugs();
	const titles = await Promise.all(slugs.map((slug) => readArticleTitle(slug)));
	return Object.fromEntries(slugs.map((slug, i) => [slug, titles[i]]));
}

/** Turns [[slug]] into a link labelled with the target's title; unknown slugs become plain text. */
export function processWikiLinks(
	content: string,
	titles: Readonly<Record<string, string>>,
): string {
	return content.replace(
		/\[\[([^|\]]+?)(?:\|([^\]]+))?\]\]/g,
		(_, slugPart: string, alias?: string) => {
			const slug = slugPart.trim();
			const title = Object.hasOwn(titles, slug) ? titles[slug] : undefined;
			const label = alias?.trim() ?? title ?? slug.replaceAll("-", " ");
			return title ? `[${label}](/me/wiki/${slug})` : label;
		},
	);
}
