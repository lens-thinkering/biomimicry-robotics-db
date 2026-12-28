# Biomimicry-for-Robotics Database — Architecture & Scaffold

A browsable, searchable site mapping biological examples to robotics subfields. The **schema is the product** — a cheap agent will bulk-populate hundreds of entries, so the data contract must be airtight.

## 1. Recommended stack

| Layer | Choice | Rationale |
|---|---|---|
| Framework | **Astro** (static site gen) | Content Collections give schema-validated Markdown/MDX with typed frontmatter — perfect for a curated DB; ships zero JS by default (fast, content-heavy friendly). Free on GitHub Pages/Netlify. |
| Data format | **MDX-per-entry with Zod-validated frontmatter** (+ generated `entries.json`) | One file per entry = clean git diffs, easy PRs, agent-writable. Build publishes a flat JSON data export at `/entries.json` (not consumed by the site). |
| Search | **In-page filter** over server-rendered cards (`src/pages/index.astro`) | No dependency, no index to keep in sync; fine at hundreds of entries. Pagefind was scaffolded originally but never wired to a UI, so it was removed. Revisit only if full-text search over MDX bodies becomes necessary. |
| Styling | Plain CSS | One small stylesheet with its own tokens; rules in DESIGN.md. |
| Images | Local `public/media/<slug>/`, linked via `url()` (applies `base`) | Open licenses only, max 1280px WebP or our own SVG. See decision #5 and AUTHORING_GUIDE.md. |

**Static-vs-backend tradeoff (decided: static):** No backend needed — content is curated, low write frequency, read-heavy. A backend/CMS only pays off if you want non-technical web editing or user submissions. If that emerges later, migrate frontmatter → a headless CMS (Sanity/Directus); the Zod schema ports directly. Flagged as decision #2.

## 2. File structure

```
biomimicry-robotics-db/
├── ARCHITECTURE.md
├── AUTHORING_GUIDE.md         # how the bulk-population agent writes entries
├── package.json
├── astro.config.mjs
├── schema/
│   ├── entry.schema.ts        # Zod schema (build-time validation) — SOURCE OF TRUTH
│   ├── entry.schema.json      # JSON Schema mirror (for non-TS tooling/agents)
│   ├── licenses.ts            # which image licenses are accepted, and links to them
│   └── taxonomy.ts            # subfields, mechanisms, tags — editable controlled vocab
├── scripts/
│   ├── _entries.ts            # shared frontmatter loader for the scripts below
│   ├── validate.ts            # CI: validate every entry vs schema, check link/img refs
│   ├── check-dois.ts          # resolve DOIs via Crossref/doi.org, flag title mismatches
│   ├── check-videos.ts        # ask YouTube whether every video can still be played
│   ├── gen-json-schema.ts     # regenerate entry.schema.json from the Zod schema
│   ├── build-index.ts         # emit public/entries.json (data export)
│   └── media/                 # find.ts: search; brief.ts: short entry notes for whoever picks; apply.ts: save picks; apply-videos.ts: add videos
└── src/
    ├── content/
    │   ├── config.ts          # Astro content collection -> imports Zod schema
    │   └── entries/
    │       ├── _TEMPLATE.mdx   # copy-to-create template w/ every field + inline docs
    │       └── *.mdx           # one file per entry (gecko-adhesion.mdx = reference example)
    ├── lib/
    │   └── site.ts            # url() base-path helper, relatedEntries()
    ├── components/
    │   ├── EntryRow.astro     # index row: name, summary, subfields
    │   ├── SubfieldNav.astro  # subfield list with counts
    │   ├── InsightTag.astro   # one engineering insight
    │   ├── Figure.astro       # one picture with its caption
    │   ├── Video.astro        # one YouTube video, loaded only when played
    │   └── Credit.astro       # who made it and its license
    └── pages/
        ├── index.astro        # landing: subfield grid + search
        ├── credits.astro      # every picture's maker and license
        ├── subfield/[slug].astro   # entries in a subfield
        └── entry/[slug].astro      # full entry view
```

## 3. Data model

Full definition in `schema/entry.schema.ts`; taxonomy in `schema/taxonomy.ts`. Each entry has: identity (slug, common + scientific name, organism image), a short + long plain-language explanation, one or more **subfield classifications**, a list of **biological mechanisms**, structured **engineering insights** (the differentiating field — see below), media (images/diagrams with credit + license), and references (papers with DOI/URL). A flattened subset is published as `entries.json` for external tools. "See also" links combine hand-picked `relatedSlugs` with entries auto-suggested from shared mechanisms/subfields (`relatedEntries()` in `src/lib/site.ts`).

**Engineering-insight tagging (decided: structured, not freeform).** This is what makes the DB useful to roboticists rather than a nature blog. Each insight = `{ subfield, principle, roboticApplication, maturity, lineage, transferGap, exampleSystems }` where `maturity ∈ {concept, lab-demo, deployed}` and `lineage ∈ {direct, inspired, analogous}`.

## 4. Taxonomy (proposed — editable)

Subfields: `manipulation, locomotion, sensing, control, structures-materials, actuation, energy, swarm-collective, human-robot-interaction`. Each entry may map to multiple. Cross-cut `mechanisms` vocab (e.g. `adhesion, compliance, morphological-computation, undulation, echolocation`) is separate and also controlled. Both live in `taxonomy.ts` and are meant to be extended — the validator warns on unknown terms rather than hard-failing, so the populating agent can propose additions.

## 5. Newsletter connection (open decision #3)

You have a `biomimicry-writeup` skill / newsletter. Two integration options scaffolded conceptually: (a) **loose** — newsletter posts link into relevant DB entries (recommended, low coupling); (b) **shared source** — DB entry MDX becomes the canonical source the newsletter draws from, with an `newsletterStatus` field. Scaffold includes an optional `newsletter` frontmatter block; left unused until you decide.

## 6. Build order & status

1. **M1 — Schema lock** — ✅ done (schema v2, see §8).
2. **M2 — Validator + one entry** — ✅ done; plus `check-dois.ts` reference gate.
3. **M3 — Pages** — ✅ index, subfield, entry views.
4. **M4 — Search** — ✅ in-page filter (Pagefind dropped, see §1).
5. **M5 — Bulk population** — 124 entries, 123 with verified references, 0 human-reviewed. Next: Landon's review.
6. **M6 — Polish** — in progress: GitHub Pages config and deploy workflow added; every entry has pictures, and `/credits/` lists them all.

## 7. Decisions log

| # | Decision | Status |
|---|---|---|
| 1 | Structured insight shape `{subfield, principle, roboticApplication, maturity, lineage, transferGap, exampleSystems}` | In effect (schema v2, §8). |
| 2 | Static MDX vs CMS | In effect: static. Revisit only for multi-editor / user submissions. |
| 3 | Newsletter integration (loose links vs shared source) | **Open.** Optional `newsletter` frontmatter block exists but is unused. |
| 4 | Subfield + mechanism vocab | Subfields unchanged. Mechanisms are 35 terms in 8 groups; possible changes are listed in §8. |
| 5 | Image policy | In effect: public domain, CC0, CC BY and CC BY-SA only, stored in the repo with credit. No NC or ND. A robot with no open photo gets a text link (`photoUrl`) to a page that has one. |

## 8. Schema v2

Implemented in `schema/entry.schema.ts` / `taxonomy.ts`. All entries use it, and v1 is no longer accepted. Renamed entries keep working through `renamedEntries` in `astro.config.mjs`; add a line there whenever a slug changes.

What v2 brought in:

- **Insight-level evidence:** `exampleSystems` become objects `{ name, org?, year?, ref }` so robotics claims are cited, not just the biology.
- **Split `maturity`:** keep the robot-tech readiness scale, and add `lineage ∈ {direct, inspired, analogous}` — whether the robot tech actually descends from the biology or is a convergent/after-the-fact analogy. Require a citation for `deployed`.
- **`transferGap`** per insight: why the principle hasn't (fully) transferred yet — the most actionable thing for a roboticist and the main differentiator vs general biomimicry catalogs.
- **Derive entry `subfields`** from its insights instead of storing both.
- **Entry granularity rule:** an entry = one organism × one strategy (e.g. `gecko-adhesion`, not `dog`).
- **Mechanism vocab:** grouped into 8 parent categories (`MECHANISM_GROUPS`); `protist` added to `organism`.
- **Review workflow:** `reviewedBy`/`reviewedAt` and a `ref` on every system are required when `reviewed: true`.

Still to do:

- Per-insight sign-off and a `/review` queue page.
- Mechanism pages.
- Mechanism vocab: consider `adaptive-network` (slime mold) and a broader `mechanosensing` term (halteres, which sense rotation, not touch).
- The mantis shrimp's club strike could be its own entry.
