// CI gate for the bulk-population agent.
// - Parse every src/content/entries/*.mdx frontmatter
// - Validate against entrySchema (hard fail)
// - Check slug matches filename, relatedSlugs resolve, local media.src exist
// - Warn (not fail) on mechanism terms outside taxonomy.ts
// - Warn on slugs that name only the organism, and on uncited robot systems
// Exits non-zero on any hard failure.
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { entrySchema, allMedia } from "../schema/entry.schema";
import { MECHANISMS } from "../schema/taxonomy";
import { LINKED_FIELDS, hasBrokenLink, textParts } from "../schema/links";
import { readAllEntries, PUBLIC_DIR, type RawEntry } from "./_entries";

const KNOWN_MECHANISMS = new Set<string>(MECHANISMS);
const MAX_IMAGE_KB = 400;

const errors: string[] = [];
const warnings: string[] = [];

function err(file: string, msg: string) {
  errors.push(`  ✖ ${file}: ${msg}`);
}
function warn(file: string, msg: string) {
  warnings.push(`  ⚠ ${file}: ${msg}`);
}

/** Links only work in some fields, and a typo would show readers the brackets. */
function checkLinks(file: string, value: unknown, path: string[] = []) {
  if (typeof value === "string") {
    const key = path.at(-1)!;
    if (LINKED_FIELDS.includes(key)) {
      if (hasBrokenLink(value)) err(file, `${path.join(".")}: broken link, write it as [words](https://…)`);
    } else if (textParts(value).some((p) => p.url)) {
      err(file, `${path.join(".")}: links only work in ${LINKED_FIELDS.join(", ")}`);
    }
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) checkLinks(file, v, [...path, k]);
  }
}

const raw = readAllEntries();

if (raw.length === 0) {
  console.error("No entries found in src/content/entries/. Nothing to validate.");
  process.exit(1);
}

// First pass: schema validation, collect valid slugs.
const validSlugs = new Set<string>();
const parsed: { entry: RawEntry; data: ReturnType<typeof entrySchema.parse> }[] = [];

for (const entry of raw) {
  const result = entrySchema.safeParse(entry.data);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const path = issue.path.join(".") || "(root)";
      err(entry.fileName, `${path}: ${issue.message}`);
    }
    continue;
  }
  const data = result.data;

  // slug must match filename (slug.mdx)
  const expected = entry.fileName.replace(/\.mdx$/, "");
  if (data.slug !== expected) {
    err(entry.fileName, `slug "${data.slug}" does not match filename "${expected}"`);
  }

  checkLinks(entry.fileName, data);
  validSlugs.add(data.slug);
  parsed.push({ entry, data });
}

// Second pass: cross-references now that all slugs are known.
for (const { entry, data } of parsed) {
  for (const rel of data.relatedSlugs) {
    if (!validSlugs.has(rel)) {
      err(entry.fileName, `relatedSlugs references unknown slug "${rel}"`);
    }
  }

  const pictures = allMedia(data);
  if (pictures.length === 0) err(entry.fileName, "no pictures: every entry needs at least one");
  for (const m of pictures) {
    const local = join(PUBLIC_DIR, m.src);
    if (!m.src.startsWith(`/media/${data.slug}/`)) {
      err(entry.fileName, `media "${m.src}" must be in /media/${data.slug}/`);
    }
    if (!existsSync(local)) {
      err(entry.fileName, `media "${m.src}" not found under public/`);
    } else if (statSync(local).size > MAX_IMAGE_KB * 1024) {
      err(entry.fileName, `media "${m.src}" is over ${MAX_IMAGE_KB} KB`);
    }
    if (!m.sourceUrl && !m.src.endsWith(".svg")) {
      err(entry.fileName, `media "${m.src}" needs a sourceUrl`);
    }
  }

  for (const mech of data.mechanisms) {
    if (!KNOWN_MECHANISMS.has(mech)) {
      warn(entry.fileName, `mechanism "${mech}" not in taxonomy.ts — add it or fix the term`);
    }
  }

  if (data.references.length === 0) {
    warn(entry.fileName, "no references");
  }

  // Granularity rule: an entry is one organism × one strategy, so the slug
  // should name both (e.g. "gecko-adhesion", not "gecko").
  if (!data.slug.includes("-")) {
    warn(entry.fileName, `slug "${data.slug}" names only the organism — use <organism>-<strategy>`);
  }
  data.insights.forEach((ins, i) => {
    for (const s of ins.exampleSystems) {
      if (!s.ref) {
        warn(entry.fileName, `insights.${i}: exampleSystem "${s.name}" has no ref (required before review)`);
      }
    }
  });
}

// Report
console.log(`\nValidated ${raw.length} entr${raw.length === 1 ? "y" : "ies"}.`);
if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  console.log(warnings.join("\n"));
}
if (errors.length) {
  console.error(`\nErrors (${errors.length}):`);
  console.error(errors.join("\n"));
  console.error("\n✖ Validation failed.");
  process.exit(1);
}
console.log("\n✔ All entries valid.");
