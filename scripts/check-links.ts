// Visit every link written into an entry's prose and report the dead ones.
//
// Run: npm run check:links
// Exits non-zero if a page is gone. Some sites refuse scripts; those are listed
// so a person can open them, and don't count as broken.
import { entrySchema } from "../schema/entry.schema";
import { textParts } from "../schema/links";
import { readAllEntries } from "./_entries";

const usedIn = new Map<string, Set<string>>();
for (const e of readAllEntries()) {
  const entry = entrySchema.parse(e.data);
  const prose = [entry.explanation, ...entry.insights.flatMap((i) => [i.roboticApplication, i.transferGap])];
  for (const { url } of prose.flatMap(textParts)) {
    if (url) usedIn.set(url, (usedIn.get(url) ?? new Set()).add(entry.slug));
  }
}

/** Publishers block scripts, so ask the DOI registry instead of the paper's page. */
const address = (url: string) => url.replace(/^https:\/\/doi\.org\//, "https://doi.org/api/handles/");

async function status(url: string): Promise<number> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(address(url), {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(15_000),
      });
      await res.body?.cancel();
      return res.status;
    } catch {
      if (attempt === 1) return 0; // no answer, twice
    }
  }
}

const queue = [...usedIn.keys()];
const refused: string[] = [];
let broken = 0;

await Promise.all(Array.from({ length: 12 }, async () => {
  for (let url = queue.pop(); url; url = queue.pop()) {
    const code = await status(url);
    const line = `${url} (${[...usedIn.get(url)!].join(", ")})`;
    if (code === 0 || code === 404 || code === 410) {
      broken++;
      console.error(`✖ ${code || "no answer"} ${line}`);
    } else if (code >= 400) {
      refused.push(`⚠ ${code} ${line}`);
    }
  }
}));

if (refused.length) console.warn(`\nThese sites refuse scripts, so open them yourself:\n${refused.join("\n")}`);
console.log(`\nChecked ${usedIn.size} links: ${broken} broken, ${refused.length} not checkable.`);
if (broken) process.exitCode = 1;
