// Save the chosen pictures and write them into the entries.
//
//   npx tsx scripts/media/apply.ts <work folder> [<slug>…]
//
// Reads <work>/picks/<slug>.json. Safe to run again: each run replaces the
// entry's `media` and `photoUrl` fields with what the picks file says.
// Credit, license and source come from the search results, not the picks.
import { mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { entrySchema } from "../../schema/entry.schema";
import { ENTRIES_DIR, PUBLIC_DIR } from "../_entries";
import { get } from "./_fetch";
import { candidatesFile, picksFile, readJson, workDir, type Candidate, type Pick, type Picks } from "./_work";
import matter from "gray-matter";

const work = workDir();
const MAX_SIDE = 1280;
const TARGET_KB = 220;
const OWN_CREDIT = "Original diagram for this site";
const OWN_LICENSE = "CC-BY-4.0";

type Item = Record<string, string | number | undefined>;

async function savePicture(slug: string, pick: Pick, cands: Candidate[]): Promise<Item> {
  const common = { alt: pick.alt, caption: pick.caption, kind: pick.kind };
  if (pick.svg) {
    const svg = readFileSync(join(PUBLIC_DIR, "media", slug, pick.svg), "utf8");
    const box = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
    if (!box) throw new Error(`${pick.svg} needs viewBox="0 0 W H"`);
    return { src: `/media/${slug}/${pick.svg}`, ...common, width: +box[1], height: +box[2], credit: OWN_CREDIT, license: OWN_LICENSE };
  }
  const c = cands.find((x) => x.n === pick.n);
  if (!c) throw new Error(`no candidate ${pick.n}`);
  const file = `${pick.name}.webp`;

  // Redrawing the pixels also drops embedded metadata such as GPS position.
  let img = sharp(await sharp(await get(join(work, "cache"), c.fullUrl)).rotate().flatten({ background: "#fff" }).toBuffer());
  if (pick.crop) {
    const { width = 0, height = 0 } = await img.metadata();
    const [l, t, w, h] = pick.crop;
    img = img.extract({
      left: Math.round(l * width), top: Math.round(t * height),
      width: Math.floor(Math.min(w, 1 - l) * width), height: Math.floor(Math.min(h, 1 - t) * height),
    });
  }
  const sized = await img.resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true }).toBuffer();
  let out = await sharp(sized).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  for (let quality = 74; out.data.length > TARGET_KB * 1024 && quality >= 50; quality -= 8) {
    out = await sharp(sized).webp({ quality }).toBuffer({ resolveWithObject: true });
  }
  // Very busy photos (leaf litter, gravel) stay large at any quality, so make those smaller.
  if (out.data.length > 380 * 1024) {
    out = await sharp(sized).resize(960, 960, { fit: "inside" }).webp({ quality: 58 }).toBuffer({ resolveWithObject: true });
  }
  writeFileSync(join(PUBLIC_DIR, "media", slug, file), out.data);
  return {
    src: `/media/${slug}/${file}`, ...common, width: out.info.width, height: out.info.height,
    credit: c.credit, license: c.license, changes: pick.crop ? "cropped" : undefined, sourceUrl: c.sourceUrl,
  };
}

const yaml = (items: Item[], indent: string) => [
  `${indent}media:`,
  ...items.flatMap((item) =>
    Object.entries(item).filter(([, v]) => v !== undefined)
      .map(([k, v], i) => `${indent}  ${i ? "  " : "- "}${k}: ${typeof v === "number" ? v : JSON.stringify(v)}`)),
];

/** Remove a `media:` block (and its nested lines) written at the given indent. */
function withoutMedia(lines: string[], indent: string): string[] {
  const out: string[] = [];
  let skipping = false;
  for (const line of lines) {
    if (line.startsWith(`${indent}media:`)) skipping = true;
    else if (skipping && line.trim() && !line.startsWith(`${indent} `)) skipping = false;
    if (!skipping) out.push(line);
  }
  return out;
}

function writeEntry(slug: string, top: Item[], byInsight: Map<number, Item[]>, photoUrls: NonNullable<Picks["photoUrls"]>) {
  const file = join(ENTRIES_DIR, `${slug}.mdx`);
  const source = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const end = source.indexOf("\n---", 4);
  let lines = source.slice(4, end).split("\n");
  lines = withoutMedia(withoutMedia(lines, ""), "    ").filter((l) => !/^\s+photoUrl:/.test(l));

  const start = lines.indexOf("insights:");
  const stop = lines.findIndex((l, i) => i > start && /^[a-zA-Z]/.test(l));
  const head = lines.slice(0, start + 1);
  const tail = lines.slice(stop);
  const insights: string[][] = [];
  for (const l of lines.slice(start + 1, stop)) {
    if (l.startsWith("  - ")) insights.push([]);
    insights.at(-1)!.push(l);
  }
  for (const [i, items] of byInsight) {
    if (!insights[i]) throw new Error(`no insight ${i}`);
    insights[i].push(...yaml(items, "    "));
  }
  for (const { system, url } of photoUrls) {
    const names = (l: string) => /^\s+- name: /.test(l) && matter(`---\n${l.trim().slice(2)}\n---`).data.name === system;
    const insight = insights.find((x) => x.some(names));
    if (!insight) throw new Error(`no robot called "${system}"`);
    insight.splice(insight.findIndex(names) + 1, 0, `        photoUrl: ${JSON.stringify(url)}`);
  }
  const at = tail.findIndex((l) => /^references:/.test(l));
  tail.splice(at < 0 ? 0 : at, 0, ...(top.length ? yaml(top, "") : []));
  const next = `---\n${[...head, ...insights.flat(), ...tail].join("\n")}${source.slice(end)}`;

  // Nothing but the picture fields may change.
  const bare = (text: string) => JSON.stringify(entrySchema.parse(matter(text).data), (k, v) => (k === "media" || k === "photoUrl" ? undefined : v));
  if (bare(next) !== bare(withoutPictures(source))) throw new Error("edit would change other fields");
  writeFileSync(file, next);
}

/** The entry with every picture field dropped, for comparing before and after. */
function withoutPictures(source: string): string {
  const end = source.indexOf("\n---", 4);
  const lines = withoutMedia(withoutMedia(source.slice(4, end).split("\n"), ""), "    ").filter((l) => !/^\s+photoUrl:/.test(l));
  return `---\n${lines.join("\n")}${source.slice(end)}`;
}

const slugs = process.argv.slice(3);
if (!slugs.length) slugs.push(...readdirSync(join(work, "picks")).map((f) => f.replace(/\.json$/, "")));
let bad = 0;
for (const slug of slugs) {
  try {
    const p = readJson<Picks | null>(picksFile(work, slug), null);
    if (!p) throw new Error("no picks file");
    const dir = join(PUBLIC_DIR, "media", slug);
    mkdirSync(dir, { recursive: true });
    const cands = readJson<Candidate[]>(candidatesFile(work, slug), []);
    const top: Item[] = [];
    const byInsight = new Map<number, Item[]>();
    const lead = p.picks.filter((x) => x.place === "lead");
    if (lead.length !== 1) throw new Error(`needs exactly one lead picture, has ${lead.length}`);
    for (const pick of [...lead, ...p.picks.filter((x) => x.place !== "lead")]) {
      const item = await savePicture(slug, pick, cands);
      const i = pick.place.match(/^insight:(\d+)$/)?.[1];
      if (i) byInsight.set(+i, [...(byInsight.get(+i) ?? []), item]);
      else top.push(item);
    }
    writeEntry(slug, top, byInsight, p.photoUrls ?? []);
    // Drop pictures left over from an earlier choice.
    const used = new Set([...top, ...[...byInsight.values()].flat()].map((m) => String(m.src).split("/").pop()));
    for (const f of readdirSync(dir)) if (f.endsWith(".webp") && !used.has(f)) unlinkSync(join(dir, f));
    const kb = readdirSync(dir).reduce((s, f) => s + statSync(join(dir, f)).size, 0) / 1024;
    console.log(`✔ ${slug}: ${p.picks.length} pictures, ${Math.round(kb)} KB`);
  } catch (e) {
    bad++;
    console.error(`✖ ${slug}: ${(e as Error).message}`);
  }
}
if (bad) process.exit(1);
