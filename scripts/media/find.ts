// Find openly licensed pictures for entries and lay them out on numbered
// contact sheets for someone (or an agent) to choose from.
//
//   npx tsx scripts/media/find.ts <work folder> <slug> [<slug>…]
//
// Looks at iNaturalist, Wikimedia Commons categories, pictures used in English
// Wikipedia articles, and figures from the entry's own CC BY papers.
// Optional <work>/queries.json tunes a search:
//   { "<slug>": { taxa, topics, search } }
// taxa: exact scientific names. topics: names of Commons categories or Wikipedia
// articles. search: free-text Commons searches, skipped when Commons is busy.
// Credit and license are copied from each source and never typed by hand.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { entrySchema, type Entry } from "../../schema/entry.schema";
import { OPEN_LICENSE } from "../../schema/licenses";
import { readAllEntries } from "../_entries";
import { get, getJson, stats } from "./_fetch";
import { candidatesFile, readJson, workDir, type Candidate } from "./_work";

type Found = Omit<Candidate, "n"> & { previewUrl: string };
interface Queries { taxa?: string[]; topics?: string[]; search?: string[] }

const work = workDir();
const cache = join(work, "cache");
const queries = readJson<Record<string, Queries>>(join(work, "queries.json"), {});
const MIN_SIDE = 480;
const failures: string[] = [];

const text = (html = "") =>
  html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/&nbsp;|&#160;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

async function attempt<T>(what: string, run: () => Promise<T[]>): Promise<T[]> {
  try {
    return await run();
  } catch (e) {
    failures.push(`${what}: ${(e as Error).message}`);
    return [];
  }
}

/** ".../licenses/by-sa/3.0/de/" -> "CC-BY-SA-3.0-DE" */
function licenseFromUrl(url = ""): string | undefined {
  if (/publicdomain\/zero/.test(url)) return "CC0-1.0";
  if (/publicdomain\/mark/.test(url)) return "Public domain";
  const m = url.match(/licenses\/([a-z-]+)\/(\d\.\d)(?:\/([a-z]{2,4})(?=\/|$))?/);
  if (!m) return undefined;
  const port = m[3] && m[3] !== "deed" ? `-${m[3].toUpperCase()}` : "";
  return `CC-${m[1].toUpperCase()}-${m[2]}${port}`;
}

const inaturalist = (name: string) => attempt(`iNaturalist ${name}`, async (): Promise<Found[]> => {
  const taxa = await getJson(cache, "https://api.inaturalist.org/v1/taxa", { q: name, per_page: 10 });
  const taxon = taxa.results.find((t: any) => t.name.toLowerCase() === name.toLowerCase());
  if (!taxon) throw new Error("no exact match");
  const obs = await getJson(cache, "https://api.inaturalist.org/v1/observations", {
    taxon_id: taxon.id, photo_license: "cc0,cc-by,cc-by-sa", order_by: "votes", per_page: 9,
  });
  return obs.results.flatMap((o: any) => {
    const p = o.photos.find((x: any) => ["cc0", "cc-by", "cc-by-sa"].includes(x.license_code));
    if (!p) return [];
    return [{
      id: `inat:${p.id}`, source: "inaturalist" as const, about: name,
      title: `${o.taxon.name}${o.quality_grade === "research" ? "" : " (identification not confirmed)"}`,
      credit: p.attribution.match(/^\(c\) (.+?), (some|no) rights/)?.[1] || o.user.name || o.user.login,
      license: p.license_code === "cc0" ? "CC0-1.0" : `${p.license_code.toUpperCase()}-4.0`,
      sourceUrl: `https://www.inaturalist.org/observations/${o.id}`,
      previewUrl: p.url.replace("/square.", "/medium."), fullUrl: p.url.replace("/square.", "/original."),
      width: p.original_dimensions?.width, height: p.original_dimensions?.height,
    }];
  });
});

const IMAGE_INFO = {
  action: "query", format: "json", prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: 500,
};
const SITE_ICONS = /logo|icon|symbol|flag|edit-|question book|padlock|disambig|wikidata|wikispecies|ambox|status iucn|\bmap\b|range|distribution|\.(ogg|webm|pdf)$/i;

/** Turn a Wikimedia answer into candidates, best-rated pictures first. */
function fromWikimedia(res: any, about: string, limit: number): Found[] {
  const pages: any[] = Object.values(res.query?.pages ?? {});
  const rated = (p: any) => (/(featured|quality|valued)/.test(p.imageinfo?.[0]?.extmetadata?.Assessments?.value ?? "") ? 0 : 1);
  return pages.sort((a, b) => rated(a) - rated(b) || (a.index ?? 0) - (b.index ?? 0)).flatMap((p) => {
    const i = p.imageinfo?.[0];
    const m = i?.extmetadata ?? {};
    const license = licenseFromUrl(m.LicenseUrl?.value) ??
      (/^(Public domain|PD)/i.test(m.LicenseShortName?.value ?? "") ? "Public domain" : "");
    const credit = text(m.Attribution?.value || m.Artist?.value).replace(/^\((.*)\)$/, "$1").replace(/^(Photo|Image|Figure design)( by)?:? /i, "").replace(/[.,]$/, "");
    if (!OPEN_LICENSE.test(license) || !credit || credit.length > 120 || !i.thumburl || SITE_ICONS.test(p.title)) return [];
    if (!/^image\/(jpeg|png|svg|tiff|webp)/.test(i.mime)) return [];
    if (i.mime !== "image/svg+xml" && Math.min(i.width, i.height) < MIN_SIDE) return [];
    return [{
      id: `commons:${i.descriptionurl}`, source: "commons" as const, about,
      title: `${p.title.replace(/^File:/, "")}. ${text(m.ImageDescription?.value).slice(0, 220)}`,
      credit, license, sourceUrl: i.descriptionurl, previewUrl: i.thumburl,
      fullUrl: i.width > 1280 || i.mime !== "image/jpeg" ? i.thumburl.replace(/\/(lossy-page1-)?\d+px-/, "/$11280px-") : i.url,
      width: i.width, height: i.height,
    }];
  }).slice(0, limit);
}

const COMMONS = "https://commons.wikimedia.org/w/api.php";

const category = (name: string, limit: number) => attempt(`Category ${name}`, async () =>
  fromWikimedia(await getJson(cache, COMMONS, {
    ...IMAGE_INFO, generator: "categorymembers", gcmtype: "file", gcmlimit: 50, gcmtitle: `Category:${name}`,
  }), name, limit));

const article = (name: string, limit: number) => attempt(`Article ${name}`, async () =>
  fromWikimedia(await getJson(cache, "https://en.wikipedia.org/w/api.php", {
    ...IMAGE_INFO, generator: "images", gimlimit: 50, titles: name, redirects: 1,
  }), name, limit));

const search = (term: string, limit: number) => attempt(`Search ${term}`, async () =>
  fromWikimedia(await getJson(cache, COMMONS, {
    ...IMAGE_INFO, generator: "search", gsrnamespace: 6, gsrlimit: limit * 2, gsrsearch: `${term} filetype:bitmap|drawing`,
  }), term, limit));

/** Figures from one CC BY paper, from PubMed Central's open bulk-download bucket. */
const figures = (paper: any) => attempt(`Paper ${paper.doi}`, async (): Promise<Found[]> => {
  const bucket = "https://pmc-oa-opendata.s3.amazonaws.com/";
  const list = (await get(cache, `${bucket}?list-type=2&prefix=${paper.pmcid}.`)).toString();
  const keys = [...list.matchAll(/<Key>(.*?)<\/Key>/g)].map((m) => m[1]);
  const xmlKey = keys.filter((k) => k.endsWith(".xml")).sort().pop();
  if (!xmlKey) throw new Error("not in the open bucket");
  const folder = xmlKey.split("/")[0];
  const xml = (await get(cache, bucket + xmlKey)).toString();
  const permissions = xml.match(/<permissions>[\s\S]*?<\/permissions>/)?.[0] ?? "";
  const license = licenseFromUrl(permissions.match(/creativecommons\.org\/[a-z]+\/[a-z-]+\/\d\.\d/)?.[0]);
  if (!license || !OPEN_LICENSE.test(license)) throw new Error(`license not confirmed in the paper (${license})`);
  const authors = String(paper.authorString ?? "").replace(/\.$/, "").split(", ");
  const by = authors.length > 2 ? `${authors[0]} et al.` : authors.join(" and ");
  return [...xml.matchAll(/<fig[ >][\s\S]*?<\/fig>/g)].flatMap(([fig]) => {
    const href = fig.match(/<graphic[^>]*xlink:href="([^"]+)"/)?.[1];
    const stem = href?.replace(/\.(jpe?g|png|gif|tiff?)$/i, "");
    const key = keys.find((k) => k.startsWith(`${folder}/`) && k.slice(folder.length + 1).replace(/\.(jpe?g|png)$/i, "") === stem && /\.(jpe?g|png)$/i.test(k));
    const label = text(fig.match(/<label>([\s\S]*?)<\/label>/)?.[1]);
    const caption = text(fig.match(/<caption[^>]*>([\s\S]*?)<\/caption>/)?.[1]);
    // The paper's license may not cover pictures it borrowed from elsewhere.
    if (!key || /permission|reproduced|adapted (from|after)|modified (from|after)|redrawn|taken from|reprinted|courtesy|copyright|©|credit:/i.test(fig)) return [];
    return [{
      id: `paper:${key}`, source: "paper" as const, about: paper.title, title: `${label} ${caption}`.slice(0, 700),
      credit: `${by}, ${paper.pubYear} (${label || "figure"})`, license,
      sourceUrl: `https://doi.org/${paper.doi}`, previewUrl: bucket + key, fullUrl: bucket + key,
    }];
  }).slice(0, 7);
});

async function openPapers(dois: string[]): Promise<any[]> {
  if (!dois.length) return [];
  return attempt(`Europe PMC lookup`, async () => {
    const res = await getJson(cache, "https://www.ebi.ac.uk/europepmc/webservices/rest/search", {
      query: dois.map((d) => `DOI:"${d}"`).join(" OR "), format: "json", resultType: "core", pageSize: 50,
    });
    return res.resultList.result.filter((r: any) => r.license === "cc by" && r.pmcid);
  });
}

const COLS = 5, CELL_W = 300, CELL_H = 262, PER_SHEET = 20;

async function contactSheets(slug: string, list: Candidate[]) {
  for (let s = 0; s * PER_SHEET < list.length; s++) {
    const part = list.slice(s * PER_SHEET, (s + 1) * PER_SHEET);
    const tiles = await Promise.all(part.map(async (c, i) => {
      const img = await sharp(join(work, "previews", slug, `${c.n}.jpg`)).resize(CELL_W - 8, CELL_H - 34, { fit: "inside" }).toBuffer();
      const left = (i % COLS) * CELL_W, top = Math.floor(i / COLS) * CELL_H;
      const label = `<svg width="${CELL_W}" height="26"><text x="4" y="20" font-family="Arial" font-weight="bold" font-size="20">${c.n} ${c.source}</text></svg>`;
      return [{ input: Buffer.from(label), left, top }, { input: img, left: left + 4, top: top + 28 }];
    }));
    await sharp({ create: { width: COLS * CELL_W, height: Math.ceil(part.length / COLS) * CELL_H, channels: 3, background: "#fff" } })
      .composite(tiles.flat()).jpeg({ quality: 82 }).toFile(join(work, "sheets", `${slug}-${s + 1}.jpg`));
  }
}

async function findFor(e: Entry) {
  const q = queries[e.slug] ?? {};
  const systems = e.insights.flatMap((i) => i.exampleSystems);
  const taxa = q.taxa?.length ? q.taxa : (e.scientificName && /^[A-Z][a-z]+( [a-z]+)?$/.test(e.scientificName) ? [e.scientificName] : []);
  const dois = [...e.references, ...systems.flatMap((s) => (s.ref ? [s.ref] : []))].flatMap((r) => (r.doi ? [r.doi] : []));
  const papers = await openPapers([...new Set(dois)]);

  const groups = await Promise.all([
    ...taxa.map(inaturalist),
    ...taxa.flatMap((t) => [category(t, 4), article(t, 4)]),
    ...(q.topics ?? []).flatMap((t) => [category(t, 7), article(t, 5)]),
    ...(q.search ?? []).map((t) => search(t, 5)),
    ...papers.map(figures),
  ]);

  // Keep earlier numbers when searching again, so existing picks stay valid.
  const kept = readJson<Candidate[]>(candidatesFile(work, e.slug), []);
  const seen = new Set(kept.map((c) => c.id));
  mkdirSync(join(work, "previews", e.slug), { recursive: true });
  const fresh = groups.flat().filter((c) => !seen.has(c.id) && seen.add(c.id));
  const loaded = await Promise.all(fresh.map((c) => attempt(`Preview ${c.id}`, async () => [{ c, img: await get(cache, c.previewUrl) }])));
  for (const { c: { previewUrl: _, ...c }, img } of loaded.flat()) {
    const n = (kept.at(-1)?.n ?? 0) + 1;
    try {
      await sharp(img).rotate().flatten({ background: "#fff" }).resize(900, 900, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 80 }).toFile(join(work, "previews", e.slug, `${n}.jpg`));
      kept.push({ n, ...c });
    } catch (err) {
      failures.push(`Preview ${c.id}: ${(err as Error).message}`);
    }
  }
  writeFileSync(candidatesFile(work, e.slug), JSON.stringify(kept, null, 1));
  await contactSheets(e.slug, kept);
  const count = (s: string) => kept.filter((c) => c.source === s).length;
  console.log(`${e.slug}: ${kept.length} (iNaturalist ${count("inaturalist")}, Commons ${count("commons")}, papers ${count("paper")})`);
}

for (const d of ["candidates", "sheets", "picks"]) mkdirSync(join(work, d), { recursive: true });
const wanted = new Set(process.argv.slice(3));
const entries = readAllEntries().map((r) => entrySchema.parse(r.data)).filter((e) => wanted.has(e.slug));
for (const s of wanted) if (!entries.some((e) => e.slug === s)) throw new Error(`No entry called "${s}"`);
await Promise.all(entries.map(findFor));
if (failures.length) console.log(`\nProblems (${failures.length}):\n  ${failures.join("\n  ")}`);
console.table(Object.fromEntries(Object.entries(stats).map(([h, x]) => [h, { ...x, seconds: Math.round(x.seconds) }])));
