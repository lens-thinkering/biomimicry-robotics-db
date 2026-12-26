// Emit public/entries.json — a flattened subset of every entry, published at
// /entries.json as a machine-readable data export for external tools/agents.
// The site itself does NOT read this file: the index page filters
// server-rendered cards in place (see src/pages/index.astro).
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { entrySchema } from "../schema/entry.schema";
import { readAllEntries, PUBLIC_DIR } from "./_entries";

interface IndexRow {
  slug: string;
  commonName: string;
  scientificName?: string;
  summary: string;
  organism: string;
  subfields: string[];
  mechanisms: string[];
  maturity: string[]; // distinct maturities across insights
  lineage: string[]; // distinct lineages across insights (v2 entries only)
  thumb?: string;
  insightPrinciples: string[];
  tags: string[];
  schemaVersion: number;
  reviewed: boolean;
}

const rows: IndexRow[] = [];

for (const entry of readAllEntries()) {
  const result = entrySchema.safeParse(entry.data);
  if (!result.success) {
    console.error(`Skipping invalid entry ${entry.fileName} (run npm run validate).`);
    continue;
  }
  const d = result.data;
  const thumb = d.media.find((m) => ["photo", "micrograph", "diagram"].includes(m.kind))?.src;

  rows.push({
    slug: d.slug,
    commonName: d.commonName,
    scientificName: d.scientificName,
    summary: d.summary,
    organism: d.organism,
    subfields: d.subfields,
    mechanisms: d.mechanisms,
    maturity: [...new Set(d.insights.map((i) => i.maturity))],
    lineage: [...new Set(d.insights.flatMap((i) => (i.lineage ? [i.lineage] : [])))],
    thumb,
    insightPrinciples: d.insights.map((i) => i.principle),
    tags: d.tags,
    schemaVersion: d.schemaVersion,
    reviewed: d.reviewed,
  });
}

rows.sort((a, b) => a.commonName.localeCompare(b.commonName));

mkdirSync(PUBLIC_DIR, { recursive: true });
const out = join(PUBLIC_DIR, "entries.json");
writeFileSync(out, JSON.stringify(rows, null, 2) + "\n");
console.log(`Wrote ${out} (${rows.length} entries).`);
