// Wiki articles excluded from the site. Their files are skipped during sync and
// any references to them are stripped from other articles. Prefer deleting an
// article from the vault; use this only to hide one temporarily.
export const HIDDEN_WIKI_SLUGS: ReadonlySet<string> = new Set<string>([]);
