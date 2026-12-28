import { z } from "zod";
import { SUBFIELDS, MATURITY, LINEAGE, ORGANISMS, type Subfield } from "./taxonomy";
import { OPEN_LICENSE } from "./licenses";

// ─── SOURCE OF TRUTH for every entry ────────────────────────────────
// Used by Astro content collection (build-time) AND scripts/validate.ts.
// Keep entry.schema.json in sync (mirror for non-TS agents).
//
// Every entry is schema v2 and says so with `schemaVersion: 2`. The field is
// kept so that a future v3 can be told apart while entries are converted.

// Images are stored in the repo, never hotlinked.
const media = z.object({
  src: z.string().regex(/^\/media\/[a-z0-9-]+\/[a-z0-9-]+\.(webp|svg)$/, "must be /media/<slug>/<name>.webp or .svg"),
  alt: z.string().regex(/\S/, "must not be empty"),      // what the picture shows, for people who can't see it
  caption: z.string().regex(/\S/, "must not be empty"),  // what the reader should notice
  kind: z.enum(["photo", "diagram", "micrograph"]),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  credit: z.string().regex(/\S/, "must not be empty"),   // who made it
  license: z.string().regex(OPEN_LICENSE, "must be public domain, CC0, CC BY or CC BY-SA, e.g. CC-BY-4.0"),
  changes: z.string().optional(),      // what we altered, e.g. "cropped" (CC BY asks for this)
  sourceUrl: z.string().url().optional(), // page the image came from; only our own diagrams omit it
});

// A YouTube video played in the page. Nothing is copied: the maker's own upload
// is embedded, and only once a reader presses play.
const video = z.object({
  youtube: z.string().regex(/^[\w-]{11}$/, "must be the 11-character YouTube id"),
  title: z.string().regex(/\S/, "must not be empty"),    // as posted
  caption: z.string().regex(/\S/, "must not be empty"),  // what the reader should notice
  credit: z.string().regex(/\S/, "must not be empty"),   // the channel that posted it
  seconds: z.number().int().positive().optional(),       // length, when known
  start: z.number().int().positive().optional(),         // skip ahead to the useful part
  aspect: z.enum(["16:9", "4:3", "9:16"]).default("16:9"),
});

const reference = z.object({
  title: z.string(),
  authors: z.string().optional(),
  year: z.number().int().optional(),
  doi: z.string().optional(),
  url: z.string().url().optional(),
});

// A named robot system plus the citation that backs the robotics claim.
const exampleSystem = z.object({
  name: z.string(),
  org: z.string().optional(),          // lab or company
  year: z.number().int().optional(),   // year of the cited demo / product
  ref: reference.optional(),           // required for `deployed` and once reviewed
  photoUrl: z.string().url().optional(), // lab or company page with a photo we can't reuse
});

// The differentiating field: structured, roboticist-facing insight.
const engineeringInsight = z.object({
  subfield: z.enum(SUBFIELDS),
  principle: z.string(),               // the biological principle, 1 sentence
  roboticApplication: z.string(),      // how it maps to a robot, 1-2 sentences
  maturity: z.enum(MATURITY),          // how far the robot tech has got
  lineage: z.enum(LINEAGE),            // how directly the tech descends from this organism
  transferGap: z.string().regex(/\S/, "must not be empty"), // why it hasn't (fully) transferred
  exampleSystems: z.array(exampleSystem).default([]),
  media: z.array(media).default([]),   // pictures of this application, shown beside it
  videos: z.array(video).default([]),  // videos of this application
});

export const entryObject = z.object({
  schemaVersion: z.literal(2),

  slug: z.string().regex(/^[a-z0-9-]+$/),
  commonName: z.string(),
  scientificName: z.string().optional(),
  organism: z.enum(ORGANISMS),

  summary: z.string().max(280),        // one-liner for cards
  explanation: z.string(),             // plain-language MDX body may extend this

  // No `subfields` field: it is derived from insights[].subfield (see below).
  // Soft vocab: kept as strings so unknown terms don't hard-fail the build.
  // scripts/validate.ts warns when a term is outside taxonomy.ts MECHANISM_GROUPS.
  mechanisms: z.array(z.string()).default([]),
  insights: z.array(engineeringInsight).min(1),

  media: z.array(media).default([]),   // first one leads the page; the rest follow the text
  videos: z.array(video).default([]),  // videos of the organism, after its pictures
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
  //    paper — including exampleSystems[].ref — and systems are real).
  //  - reviewed: Landon has read the full entry end-to-end. Independent of the
  //    above — an entry can have verified references but still be an unread draft.
  //    reviewed: true also requires reviewedBy + reviewedAt.
  referencesVerified: z.boolean().default(false),
  reviewed: z.boolean().default(false),
  reviewedBy: z.string().optional(),
  reviewedAt: z.coerce.date().optional(),      // YYYY-MM-DD
}).strict(); // unknown top-level fields (e.g. a hand-written `subfields`) are errors

type RuleFields = Pick<
  z.output<typeof entryObject>,
  "insights" | "reviewed" | "reviewedBy" | "reviewedAt"
>;

/** Rules that can't be expressed in the object shape alone. */
export function entryRules(e: RuleFields, ctx: z.RefinementCtx): void {
  const issue = (path: (string | number)[], message: string) =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

  e.insights.forEach((ins, i) => {
    const at = (k: string, ...rest: (string | number)[]) => ["insights", i, k, ...rest];

    ins.exampleSystems.forEach((s, j) => {
      if (e.reviewed && !s.ref) {
        issue(at("exampleSystems", j, "ref"), `reviewed entries need a citation for "${s.name}"`);
      }
    });

    if (ins.maturity === "deployed" && !ins.exampleSystems.some((s) => s.ref)) {
      issue(at("maturity"), "deployed requires at least one exampleSystem with a ref");
    }
  });

  if (e.reviewed) {
    if (!e.reviewedBy) issue(["reviewedBy"], "reviewed: true requires reviewedBy");
    if (!e.reviewedAt) issue(["reviewedAt"], "reviewed: true requires reviewedAt (YYYY-MM-DD)");
  }
}

/** Add `subfields`, derived from the insights (order of first appearance). */
export function deriveSubfields<E extends { insights: { subfield: Subfield }[] }>(
  e: E
): E & { subfields: Subfield[] } {
  return {
    ...e,
    subfields: [...new Set(e.insights.map((i) => i.subfield))],
  };
}

export const entrySchema = entryObject.superRefine(entryRules).transform(deriveSubfields);

export type Entry = z.output<typeof entrySchema>;
export type Insight = Entry["insights"][number];
export type ExampleSystem = z.output<typeof exampleSystem>;
export type Reference = z.output<typeof reference>;
export type Media = z.output<typeof media>;
export type Video = z.output<typeof video>;

/** Every picture in an entry, in page order. */
export function allMedia(e: { media: Media[]; insights: { media: Media[] }[] }): Media[] {
  return [...e.media, ...e.insights.flatMap((i) => i.media)];
}

/** Every video in an entry, in page order. */
export function allVideos(e: { videos: Video[]; insights: { videos: Video[] }[] }): Video[] {
  return [...e.videos, ...e.insights.flatMap((i) => i.videos)];
}
