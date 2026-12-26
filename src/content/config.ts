import { defineCollection } from "astro:content";
import { entryObject, versionRules, deriveSubfields } from "../../schema/entry.schema";

// The MDX frontmatter is validated at build time against the Zod schema —
// same source of truth used by scripts/validate.ts.
// Astro reserves `slug` (it derives one from the filename), so it must not be
// in the collection schema. We keep `slug` in entryObject for the standalone
// validator, which enforces slug === filename — so Astro's `entry.slug` always
// matches the authored `slug`. The version rules and subfield derivation are
// re-applied after the omit (same functions as entrySchema).
const entries = defineCollection({
  type: "content",
  schema: entryObject.omit({ slug: true }).superRefine(versionRules).transform(deriveSubfields),
});

export const collections = { entries };
