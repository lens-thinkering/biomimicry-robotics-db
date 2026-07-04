import { defineCollection } from "astro:content";
import { entrySchema } from "../../schema/entry.schema";

// The MDX frontmatter is validated at build time against the Zod schema —
// same source of truth used by scripts/validate.ts.
// Astro reserves `slug` (it derives one from the filename), so it must not be
// in the collection schema. We keep `slug` in entrySchema for the standalone
// validator, which enforces slug === filename — so Astro's `entry.slug` always
// matches the authored `slug`.
const entries = defineCollection({
  type: "content",
  schema: entrySchema.omit({ slug: true }),
});

export const collections = { entries };
