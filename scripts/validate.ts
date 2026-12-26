// CI gate for the bulk-population agent.
// - Parse every src/content/entries/*.mdx frontmatter
// - Validate against entrySchema (hard fail)
// - Check slug matches filename, relatedSlugs resolve, local media.src exist
// - Warn (not fail) on mechanism terms outside taxonomy.ts
// - v2 entries: schema enforces lineage/transferGap/cited systems (see
//   entry.schema.ts versionRules); here we add soft warnings on top
// - Report v1 → v2 migration progress
// Exits non-zero on any hard failure.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { entrySchema, CURRENT_SCHEMA_VERSION, systemsOf } from "../schema/entry.schema";
import { MECHANISMS } from "../schema/taxonomy";
import { readAllEntries, PUBLIC_DIR, type RawEntry } from "./_entries";

const KNOWN_MECHANISMS = new Set<string>(MECHANISMS);

const errors: string[] = [];
const warnings: string[] = [];

function err(file: string, msg: string) {
  errors.push(`  ✖ ${file}: ${msg}`);
}
function warn(file: string, msg: string) {
  warnings.push(`  ⚠ ${file}: ${msg}`);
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

  for (const m of data.media) {
    // Only check local assets (leading slash). External URLs are trusted here.
    if (m.src.startsWith("/")) {
      const local = join(PUBLIC_DIR, m.src.replace(/^\//, ""));
      if (!existsSync(local)) {
        err(entry.fileName, `media.src "${m.src}" not found under public/`);
      }
    }
    if (/TODO/i.test(m.credit) || /TODO/i.test(m.license)) {
      warn(entry.fileName, `media "${m.src}" has TODO credit/license`);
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

  if (data.schemaVersion >= 2) {
    // Granularity rule: an entry is one organism × one strategy, so the slug
    // should name both (e.g. "gecko-adhesion", not "gecko").
    if (!data.slug.includes("-")) {
      warn(entry.fileName, `slug "${data.slug}" names only the organism — use <organism>-<strategy>`);
    }
    data.insights.forEach((ins, i) => {
      for (const s of systemsOf(ins)) {
        if (!s.ref) {
          warn(entry.fileName, `insights.${i}: exampleSystem "${s.name}" has no ref (required before review)`);
        }
      }
    });
  }
}

// Migration progress (v1 entries are still accepted — see entry.schema.ts).
const migrated = parsed.filter((p) => p.data.schemaVersion >= CURRENT_SCHEMA_VERSION).length;

// Report
console.log(`\nValidated ${raw.length} entr${raw.length === 1 ? "y" : "ies"}.`);
console.log(`Schema v${CURRENT_SCHEMA_VERSION}: ${migrated}/${parsed.length} migrated.`);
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
