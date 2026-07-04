// Shared entry loading used by validate.ts and build-index.ts.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";
import matter from "gray-matter";

const here = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(here, "..");
export const ENTRIES_DIR = resolve(REPO_ROOT, "src/content/entries");
export const PUBLIC_DIR = resolve(REPO_ROOT, "public");

export interface RawEntry {
  file: string; // absolute path
  fileName: string; // basename
  data: Record<string, unknown>; // frontmatter
  body: string; // MDX body after frontmatter
}

/** All entry .mdx files except the template. */
export function listEntryFiles(): string[] {
  return readdirSync(ENTRIES_DIR)
    .filter((f) => f.endsWith(".mdx") && !f.startsWith("_"))
    .sort()
    .map((f) => join(ENTRIES_DIR, f));
}

export function readEntry(file: string): RawEntry {
  const parsed = matter(readFileSync(file, "utf8"));
  return {
    file,
    fileName: file.split(/[\\/]/).pop()!,
    data: parsed.data,
    body: parsed.content.trim(),
  };
}

export function readAllEntries(): RawEntry[] {
  return listEntryFiles().map(readEntry);
}
