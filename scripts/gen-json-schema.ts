// Generate schema/entry.schema.json from the Zod source of truth.
// Run: npm run schema:json  (after changing entry.schema.ts / taxonomy.ts)
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { zodToJsonSchema } from "zod-to-json-schema";
import { entrySchema } from "../schema/entry.schema";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "../schema/entry.schema.json");

const jsonSchema = zodToJsonSchema(entrySchema, {
  name: "BiomimicryEntry",
  $refStrategy: "none",
});

const withComment = {
  $comment:
    "GENERATED from schema/entry.schema.ts via `npm run schema:json`. Do not edit by hand.",
  ...jsonSchema,
};

writeFileSync(out, JSON.stringify(withComment, null, 2) + "\n");
console.log(`Wrote ${out}`);
