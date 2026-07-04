# Biomimicry-for-Robotics Database — Architecture & Scaffold

A browsable, searchable site mapping biological examples to robotics subfields. The **schema is the product** — a cheap agent will bulk-populate hundreds of entries, so the data contract must be airtight.

## 1. Recommended stack

| Layer | Choice | Rationale |
|---|---|---|
| Framework | **Astro** (static site gen) | Content Collections give schema-validated Markdown/MDX with typed frontmatter — perfect for a curated DB; ships zero JS by default (fast, content-heavy friendly). Free on GitHub Pages/Netlify. |
| Data format | **MDX-per-entry with Zod-validated frontmatter** (+ generated `entries.json`) | One file per entry = clean git diffs, easy PRs, agent-writable. Build emits a flat JSON index for client search. |
| Search | **Pagefind** (or Fuse.js on the generated JSON) | Pagefind indexes static output, works offline, no backend. |
| Styling | Tailwind | Fast, agent-friendly. |
| Images | Local `/public` + Astro `<Image>` optimization | Store thumbnails; hotlink source institutions where license requires. |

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
│   └── taxonomy.ts            # subfields, mechanisms, tags — editable controlled vocab
├── scripts/
│   ├── validate.ts            # CI: validate every entry vs schema, check link/img refs
│   └── build-index.ts         # emit public/entries.json for search
└── src/
    ├── content/
    │   ├── config.ts          # Astro content collection -> imports Zod schema
    │   └── entries/
    │       ├── _TEMPLATE.mdx   # copy-to-create template w/ every field + inline docs
    │       └── gecko-adhesion.mdx  # ONE worked example entry
    ├── components/
    │   ├── EntryCard.astro    # grid card: thumb, name, subfield chips
    │   ├── SubfieldNav.astro  # taxonomy sidebar/filter
    │   └── InsightTag.astro   # renders engineering-insight tags
    └── pages/
        ├── index.astro        # landing: subfield grid + search
        ├── subfield/[slug].astro   # entries in a subfield
        └── entry/[slug].astro      # full entry view
```

## 3. Data model

Full definition in `schema/entry.schema.ts`; taxonomy in `schema/taxonomy.ts`. Each entry has: identity (slug, common + scientific name, organism image), a short + long plain-language explanation, one or more **subfield classifications**, a list of **biological mechanisms**, structured **engineering insights** (the differentiating field — see below), media (images/diagrams with credit + license), and references (papers with DOI/URL). Search index is a flattened subset emitted to `entries.json`.

**Engineering-insight tagging (decided: structured, not freeform).** This is what makes the DB useful to roboticists rather than a nature blog. Each insight = `{ subfield, principle, roboticApplication, maturity }` where `maturity ∈ {concept, lab-demo, deployed}`. Marked as decision #1 for you to confirm the shape.

## 4. Taxonomy (proposed — editable)

Subfields: `manipulation, locomotion, sensing, control, structures-materials, actuation, energy, swarm-collective, human-robot-interaction`. Each entry may map to multiple. Cross-cut `mechanisms` vocab (e.g. `adhesion, compliance, morphological-computation, undulation, echolocation`) is separate and also controlled. Both live in `taxonomy.ts` and are meant to be extended — the validator warns on unknown terms rather than hard-failing, so the populating agent can propose additions.

## 5. Newsletter connection (open decision #3)

You have a `biomimicry-writeup` skill / newsletter. Two integration options scaffolded conceptually: (a) **loose** — newsletter posts link into relevant DB entries (recommended, low coupling); (b) **shared source** — DB entry MDX becomes the canonical source the newsletter draws from, with an `newsletterStatus` field. Scaffold includes an optional `newsletter` frontmatter block; left unused until you decide.

## 6. Build order

1. **M1 — Schema lock**: finalize `entry.schema.ts` + `taxonomy.ts` + `_TEMPLATE.mdx`; you approve. *Everything downstream depends on this.*
2. **M2 — Validator + one entry**: `validate.ts` green on the gecko example; content collection wired.
3. **M3 — Pages**: index, subfield, entry views rendering the one example.
4. **M4 — Search**: `build-index.ts` + Pagefind.
5. **M5 — Bulk population**: hand `AUTHORING_GUIDE.md` + schema to the cheap agent; batch entries by subfield, validator gates each.
6. **M6 — Polish**: image optimization, credits/license page, deploy.

## 7. Open decisions (see chat summary)

1. Confirm the structured engineering-insight shape `{subfield, principle, roboticApplication, maturity}` vs simpler freeform tags.
2. Static MDX now vs CMS (only matters if non-technical/multi-editor or user submissions wanted).
3. Newsletter integration: loose links, shared source, or none for now.
4. Approve/edit the proposed subfield + mechanism vocab before bulk population.
5. Image policy: host thumbnails locally (license risk) vs hotlink/credit-only.
