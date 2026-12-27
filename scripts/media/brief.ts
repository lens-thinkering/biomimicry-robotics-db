// Write a short brief per entry for whoever chooses its pictures: what the
// entry says, and what each numbered candidate is.
//
//   npx tsx scripts/media/brief.ts <work folder> [<slug>…]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { entrySchema } from "../../schema/entry.schema";
import { readAllEntries } from "../_entries";
import { candidatesFile, readJson, workDir, type Candidate } from "./_work";

const work = workDir();
const wanted = new Set(process.argv.slice(3));
mkdirSync(join(work, "briefs"), { recursive: true });
for (const raw of readAllEntries()) {
  const e = entrySchema.parse(raw.data);
  const cands = readJson<Candidate[]>(candidatesFile(work, e.slug), []);
  if (!cands.length || (wanted.size && !wanted.has(e.slug))) continue;
  const sheets = Array.from({ length: Math.ceil(cands.length / 20) }, (_, i) => `sheets/${e.slug}-${i + 1}.jpg`);
  const insights = e.insights.map((x, i) =>
    `insight:${i} ${x.principle}\n  In robots: ${x.roboticApplication.trim()}\n  Robots named: ${x.exampleSystems.map((s) => s.name).join("; ") || "none"}`);
  const list = cands.map((c) => `${c.n} ${c.source} | ${c.title.slice(0, c.source === "paper" ? 260 : 130)}`);
  writeFileSync(join(work, "briefs", `${e.slug}.md`), [
    `# ${e.commonName} (${e.scientificName ?? "no single species"})`, e.summary, "", e.explanation.trim(), "",
    ...insights, "", `Contact sheets: ${sheets.join(", ")}`, "", "Candidates:", ...list, "",
  ].join("\n"));
}
