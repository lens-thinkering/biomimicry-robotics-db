import { z } from "zod";
import { SUBFIELDS, MATURITY, LINEAGE, ORGANISMS, type Subfield } from "./taxonomy";

// ─── SOURCE OF TRUTH for every entry ────────────────────────────────
// Used by Astro content collection (build-time) AND scripts/validate.ts.
// Keep entry.schema.json in sync (mirror for non-TS agents).
//
// SCHEMA VERSIONS — migration is "expand / contract":
//   v1 (default)  original shape. Still accepted while entries are migrated.
//   v2            entry declares `schemaVersion: 2` and gets the stricter rules
//                 in `versionRules` below (lineage, transferGap, cited systems,
//                 derived subfields, review metadata).
// Once every entry is v2, delete the v1 branch and make the v2 fields required
// in the object schema itself (the "contract" step).

export const CURRENT_SCHEMA_VERSION = 2;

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

// v2: a named robot system plus the citation that backs the robotics claim.
const exampleSystem = z.object({
  name: z.string(),
  org: z.string().optional(),          // lab or company
  year: z.number().int().optional(),   // year of the cited demo / product
  ref: reference.optional(),           // required for `deployed` and once reviewed
});

// The differentiating field: structured, roboticist-facing insight.
const engineeringInsight = z.object({
  subfield: z.enum(SUBFIELDS),
  principle: z.string(),               // the biological principle, 1 sentence
  roboticApplication: z.string(),      // how it maps to a robot, 1-2 sentences
  maturity: z.enum(MATURITY),          // how far the robot tech has got
  lineage: z.enum(LINEAGE).optional(), // v2 required: direct | inspired | analogous
  transferGap: z.string().optional(),  // v2 required: why it hasn't (fully) transferred
  // v1: plain names. v2: exampleSystem objects only.
  exampleSystems: z.array(z.union([z.string(), exampleSystem])).optional(),
});

export const entryObject = z.object({
  schemaVersion: z.union([z.literal(1), z.literal(2)]).default(1),

  slug: z.string().regex(/^[a-z0-9-]+$/),
  commonName: z.string(),
  scientificName: z.string().optional(),
  organism: z.enum(ORGANISMS),

  summary: z.string().max(280),        // one-liner for cards
  explanation: z.string(),             // plain-language MDX body may extend this

  // v1: required (>=1). v2: OMIT — derived from insights[].subfield.
  subfields: z.array(z.enum(SUBFIELDS)).optional(),
  // Soft vocab: kept as strings so unknown terms don't hard-fail the build.
  // scripts/validate.ts warns when a term is outside taxonomy.ts MECHANISM_GROUPS.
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
  //    paper — including exampleSystems[].ref — and systems are real).
  //  - reviewed: Landon has read the full entry end-to-end. Independent of the
  //    above — an entry can have verified references but still be an unread draft.
  //    v2: reviewed: true also requires reviewedBy + reviewedAt.
  referencesVerified: z.boolean().default(false),
  reviewed: z.boolean().default(false),
  reviewedBy: z.string().optional(),
  reviewedAt: z.coerce.date().optional(),      // YYYY-MM-DD
});

type EntryInputShape = z.output<typeof entryObject>;
type VersionedFields = Pick<
  EntryInputShape,
  "schemaVersion" | "subfields" | "insights" | "reviewed" | "reviewedBy" | "reviewedAt"
>;

/** Per-version rules that can't be expressed in the object shape alone. */
export function versionRules(e: VersionedFields, ctx: z.RefinementCtx): void {
  const issue = (path: (string | number)[], message: string) =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

  if (e.schemaVersion === 1) {
    if (!e.subfields || e.subfields.length === 0) {
      issue(["subfields"], "v1 entries need at least one subfield");
    }
    return;
  }

  // ── v2 ──
  if (e.subfields !== undefined) {
    issue(["subfields"], "v2 derives subfields from insights[].subfield — remove this field");
  }

  e.insights.forEach((ins, i) => {
    const at = (k: string, ...rest: (string | number)[]) => ["insights", i, k, ...rest];
    if (!ins.lineage) issue(at("lineage"), "v2 requires lineage (direct | inspired | analogous)");
    if (!ins.transferGap?.trim()) issue(at("transferGap"), "v2 requires transferGap");

    const systems = ins.exampleSystems ?? [];
    systems.forEach((s, j) => {
      if (typeof s === "string") {
        issue(at("exampleSystems", j), `v2 exampleSystems must be objects ({ name, org, year, ref }), got "${s}"`);
      } else if (e.reviewed && !s.ref) {
        issue(at("exampleSystems", j, "ref"), `reviewed entries need a citation for "${s.name}"`);
      }
    });

    if (ins.maturity === "deployed") {
      const cited = systems.some((s) => typeof s !== "string" && s.ref);
      if (!cited) {
        issue(at("maturity"), "deployed requires at least one exampleSystem with a ref");
      }
    }
  });

  if (e.reviewed) {
    if (!e.reviewedBy) issue(["reviewedBy"], "reviewed: true requires reviewedBy");
    if (!e.reviewedAt) issue(["reviewedAt"], "reviewed: true requires reviewedAt (YYYY-MM-DD)");
  }
}

/** Fill `subfields` from insights for v2 (order of first appearance). */
export function deriveSubfields<E extends { subfields?: Subfield[]; insights: { subfield: Subfield }[] }>(
  e: E
): E & { subfields: Subfield[] } {
  return {
    ...e,
    subfields: e.subfields ?? [...new Set(e.insights.map((i) => i.subfield))],
  };
}

export const entrySchema = entryObject.superRefine(versionRules).transform(deriveSubfields);

export type Entry = z.output<typeof entrySchema>;
export type Insight = Entry["insights"][number];
export type ExampleSystem = z.output<typeof exampleSystem>;
export type Reference = z.output<typeof reference>;

/** Normalise v1 string systems and v2 objects to one shape for rendering. */
export function systemsOf(ins: Pick<Insight, "exampleSystems">): ExampleSystem[] {
  return (ins.exampleSystems ?? []).map((s) => (typeof s === "string" ? { name: s } : s));
}
