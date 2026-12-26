// Resolve every DOI in the database and flag ones that are broken or point to
// the wrong paper. Uses the Crossref REST API (gives us the real title for a
// content check) with a doi.org Handle-API fallback for DOIs Crossref doesn't
// index (e.g. DataCite-registered chapters).
//
// Run: npm run check:dois
//      CROSSREF_MAILTO=you@example.com npm run check:dois   (recommended)
// Exit non-zero if any DOI is BROKEN (does not resolve anywhere).
// Title MISMATCHes are reported as warnings (heuristic, may be false positives).
import { entrySchema, systemsOf } from "../schema/entry.schema";
import { readAllEntries } from "./_entries";

// Crossref routes requests that carry a contact address to its faster "polite
// pool". Read it from the environment so no personal address lives in the repo;
// without it, requests go to the public pool (slower, more rate-limiting).
const MAILTO = process.env.CROSSREF_MAILTO?.trim();
const UA = `biomimicry-robotics-db/0.1${MAILTO ? ` (mailto:${MAILTO})` : ""}`;
if (!MAILTO) {
  console.log("ℹ CROSSREF_MAILTO not set — using Crossref's public pool (may rate-limit).");
}

type Status = "ok" | "no-crossref" | "broken" | "error";
interface Result {
  slug: string;
  doi: string;
  entryTitle: string;
  status: Status;
  crossrefTitle?: string;
  mismatch?: boolean;
}

const STOP = new Set([
  "the", "a", "an", "of", "and", "in", "on", "for", "to", "by", "with", "its",
  "role", "system", "systems", "using", "via", "from", "at", "as",
]);

function words(s: string): Set<string> {
  return new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9 ]+/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
  );
}

/** Loose Jaccard overlap of significant words; < 0.4 → likely different papers. */
function titlesMatch(a: string, b: string): boolean {
  const wa = words(a);
  const wb = words(b);
  if (wa.size === 0 || wb.size === 0) return true; // can't judge
  let inter = 0;
  for (const w of wa) if (wb.has(w)) inter++;
  const union = new Set([...wa, ...wb]).size;
  return inter / union >= 0.4;
}

async function fetchJson(url: string, timeoutMs = 15000): Promise<{ status: number; body: any }> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, signal: ctrl.signal });
    let body: any = null;
    try {
      body = await res.json();
    } catch {
      /* non-JSON */
    }
    return { status: res.status, body };
  } finally {
    clearTimeout(t);
  }
}

async function checkDoi(doi: string): Promise<{ status: Status; crossrefTitle?: string }> {
  const clean = doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  // 1) Crossref (also gives us the title)
  try {
    const cr = await fetchJson(`https://api.crossref.org/works/${encodeURIComponent(clean)}`);
    if (cr.status === 200 && cr.body?.message) {
      const title: string | undefined = cr.body.message.title?.[0];
      return { status: "ok", crossrefTitle: title };
    }
    if (cr.status !== 404) {
      // rate limit / transient
      return { status: "error" };
    }
  } catch {
    return { status: "error" };
  }
  // 2) Not in Crossref → does the DOI exist at all? (Handle API)
  try {
    const h = await fetchJson(`https://doi.org/api/handles/${encodeURIComponent(clean)}`);
    if (h.status === 200 && h.body?.responseCode === 1) return { status: "no-crossref" };
    return { status: "broken" };
  } catch {
    return { status: "error" };
  }
}

const results: Result[] = [];

for (const entry of readAllEntries()) {
  const parsed = entrySchema.safeParse(entry.data);
  if (!parsed.success) continue; // validate.ts is the schema gate
  const slug = parsed.data.slug;
  // Entry-level references plus the citations behind each insight's robot systems.
  const refs = [
    ...parsed.data.references,
    ...parsed.data.insights.flatMap((ins) => systemsOf(ins).flatMap((s) => (s.ref ? [s.ref] : []))),
  ];
  for (const ref of refs) {
    if (!ref.doi) continue;
    const { status, crossrefTitle } = await checkDoi(ref.doi);
    const mismatch =
      status === "ok" && crossrefTitle ? !titlesMatch(ref.title, crossrefTitle) : false;
    results.push({ slug, doi: ref.doi, entryTitle: ref.title, status, crossrefTitle, mismatch });
    await new Promise((r) => setTimeout(r, 100)); // be polite to the API
  }
}

const broken = results.filter((r) => r.status === "broken");
const errors = results.filter((r) => r.status === "error");
const mismatches = results.filter((r) => r.mismatch);
const noCrossref = results.filter((r) => r.status === "no-crossref");

console.log(`\nChecked ${results.length} DOIs across the database.\n`);

if (noCrossref.length) {
  console.log(`Resolves but not in Crossref (${noCrossref.length}) — likely fine, can't title-check:`);
  for (const r of noCrossref) console.log(`  · ${r.slug}: ${r.doi}`);
  console.log("");
}
if (mismatches.length) {
  console.log(`⚠ Title mismatch (${mismatches.length}) — DOI resolves but to a different paper?`);
  for (const r of mismatches) {
    console.log(`  ⚠ ${r.slug}: ${r.doi}`);
    console.log(`      entry:    "${r.entryTitle}"`);
    console.log(`      crossref: "${r.crossrefTitle}"`);
  }
  console.log("");
}
if (errors.length) {
  console.log(`Could not check (${errors.length}) — network/rate-limit, rerun:`);
  for (const r of errors) console.log(`  ? ${r.slug}: ${r.doi}`);
  console.log("");
}
if (broken.length) {
  console.error(`✖ BROKEN DOIs (${broken.length}) — do not resolve anywhere:`);
  for (const r of broken) {
    console.error(`  ✖ ${r.slug}: ${r.doi}  ("${r.entryTitle}")`);
  }
  console.error("\n✖ DOI check failed.");
  process.exit(1);
}

console.log("✔ No broken DOIs." + (mismatches.length ? " (Review title mismatches above.)" : ""));
