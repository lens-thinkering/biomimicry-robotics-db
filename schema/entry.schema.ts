import { z } from "zod";
import { SUBFIELDS, MATURITY } from "./taxonomy";

// ─── SOURCE OF TRUTH for every entry ────────────────────────────────
// Used by Astro content collection (build-time) AND scripts/validate.ts.
// Keep entry.schema.json in sync (mirror for non-TS agents).

const media = z.object({
  src: z.string(),                     // /public path or external URL
  alt: z.string(),
  kind: z.enum(["photo", "diagram", "micrograph", "video"]),
  credit: z.string(),                  // REQUIRED — who made it
  license: z.string(),                 // e.g. "CC-BY-4.0", "©, hotlink only"
  sourceUrl: z.string().url().optional(),
});

const reference = z.object({
  title: z.string(),
  authors: z.string().optional(),
  year: z.number().int().optional(),
  doi: z.string().optional(),
  url: z.string().url().optional(),
});

// The differentiating field: structured, roboticist-facing insight.
const engineeringInsight = z.object({
  subfield: z.enum(SUBFIELDS),
  principle: z.string(),               // the biological principle, 1 sentence
  roboticApplication: z.string(),      // how it maps to a robot, 1-2 sentences
  maturity: z.enum(MATURITY),          // concept | lab-demo | deployed
  exampleSystems: z.array(z.string()).optional(), // named robots that used it
});

export const entrySchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  commonName: z.string(),
  scientificName: z.string().optional(),
  organism: z.enum(["animal", "plant", "fungus", "microbe", "collective", "other"]),

  summary: z.string().max(280),        // one-liner for cards
  explanation: z.string(),             // plain-language MDX body may extend this

  subfields: z.array(z.enum(SUBFIELDS)).min(1),
  // Soft vocab: kept as strings so unknown terms don't hard-fail the build.
  // scripts/validate.ts warns when a term is outside taxonomy.ts MECHANISMS.
  mechanisms: z.array(z.string()).default([]),
  insights: z.array(engineeringInsight).min(1),

  media: z.array(media).default([]),
  references: z.array(reference).default([]),

  tags: z.array(z.string()).default([]),       // free tags (search only, uncontrolled)
  relatedSlugs: z.array(z.string()).default([]),

  // Optional newsletter link (open decision #3) — unused until enabled.
  newsletter: z.object({
    status: z.enum(["none", "planned", "published"]).default("none"),
    url: z.string().url().optional(),
  }).optional(),

  // Two-stage review:
  //  - referencesVerified: every citation checked (DOIs resolve to the right
  //    paper, exampleSystems are real). Flipped by the reference-verification
  //    pass / check-dois gate.
  //  - reviewed: Landon has read the full entry end-to-end. Independent of the
  //    above — an entry can have verified references but still be an unread draft.
  referencesVerified: z.boolean().default(false),
  reviewed: z.boolean().default(false), // human sign-off after agent drafts it
});

export type Entry = z.infer<typeof entrySchema>;
