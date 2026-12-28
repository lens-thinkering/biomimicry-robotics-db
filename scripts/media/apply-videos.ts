// Write chosen YouTube videos into entries.
//
// Run: npx tsx scripts/media/apply-videos.ts <work folder> [slug ...]
// Reads <work folder>/picks/<slug>.json:
//   { "slug": "...", "videos": [{ "youtube": "<id>", "place": "entry" | "insight:0", "caption": "...", "start": 12, "seconds": 95 }] }
// "start" (skip to this second) and "seconds" (length) are optional. Title,
// channel and shape come from YouTube, not the picks. Running it again replaces
// an entry's videos.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import { entrySchema } from "../../schema/entry.schema";
import { ENTRIES_DIR } from "../_entries";
import { youtubeInfo } from "./_youtube";

interface Pick { youtube: string; place: string; caption: string; start?: number; seconds?: number }
type Item = Record<string, string | number | undefined>;

const [work, ...wanted] = process.argv.slice(2);
if (!work) throw new Error("usage: apply-videos.ts <work folder> [slug ...]");
const picksDir = join(work, "picks");
const slugs = wanted.length ? wanted : readdirSync(picksDir).map((f) => f.replace(/\.json$/, ""));

async function toItem(pick: Pick): Promise<Item> {
  const v = await youtubeInfo(pick.youtube);
  if (!v.ok) throw new Error(`${pick.youtube} is not available for embedding`);
  if (pick.start && pick.seconds && pick.start >= pick.seconds) throw new Error(`${pick.youtube} starts after it ends`);
  return {
    youtube: v.id, title: v.title.trim(), caption: pick.caption, credit: v.channel.trim(),
    seconds: pick.seconds, start: pick.start, aspect: v.aspect === "16:9" ? undefined : v.aspect,
  };
}

const yaml = (items: Item[], indent: string) => items.length === 0 ? [] : [
  `${indent}videos:`,
  ...items.flatMap((item) =>
    Object.entries(item).filter(([, value]) => value !== undefined)
      .map(([key, value], i) => `${indent}  ${i ? "  " : "- "}${key}: ${JSON.stringify(value)}`)),
];

/** Drop every `videos:` block, at entry or insight level. */
function withoutVideos(lines: string[]): string[] {
  let indent = -1;
  return lines.filter((line) => {
    const depth = line.search(/\S/);
    if (/^( {4})?videos:/.test(line)) { indent = depth; return false; }
    if (indent >= 0 && depth > indent) return false;
    indent = -1;
    return true;
  });
}

let failed = false;
for (const slug of slugs) {
  try {
    const file = join(ENTRIES_DIR, `${slug}.mdx`);
    if (!existsSync(file)) throw new Error("no such entry");
    const { videos }: { videos: Pick[] } = JSON.parse(readFileSync(join(picksDir, `${slug}.json`), "utf8"));
    const placed = await Promise.all(videos.map(async (p) => ({ place: p.place, item: await toItem(p) })));
    const at = (place: string) => placed.filter((p) => p.place === place).map((p) => p.item);

    const source = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    const end = source.indexOf("\n---", 4);
    const out: string[] = [];
    let insight = -1;
    let inInsights = false;
    const used = new Set<string>();
    const add = (place: string, indent: string) => { used.add(place); out.push(...yaml(at(place), indent)); };
    for (const line of withoutVideos(source.slice(4, end).split("\n"))) {
      const topLevel = /^[a-zA-Z]/.test(line);
      if (inInsights && (topLevel || line.startsWith("  - ")) && insight >= 0) add(`insight:${insight}`, "    ");
      if (topLevel) inInsights = line === "insights:";
      else if (inInsights && line.startsWith("  - ")) insight++;
      if (line.startsWith("references:")) add("entry", "");
      out.push(line);
    }
    const lost = placed.find((p) => !used.has(p.place));
    if (lost) throw new Error(`nowhere to put "${lost.place}"`);

    const next = `---\n${out.join("\n")}${source.slice(end)}`;
    const check = entrySchema.safeParse(matter(next).data);
    if (!check.success) throw new Error(JSON.stringify(check.error.issues));
    writeFileSync(file, next);
    console.log(`✔ ${slug}: ${placed.length} videos`);
  } catch (error) {
    failed = true;
    console.error(`✖ ${slug}: ${(error as Error).message}`);
  }
}
if (failed) process.exitCode = 1;
