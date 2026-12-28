# Biomimicry → Robotics Database

A browsable, searchable static site mapping biological examples to robotics
subfields. Each entry carries **structured engineering insights** (`principle →
roboticApplication → maturity`) aimed at roboticists, not just nature trivia.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the design and current status, and
[AUTHORING_GUIDE.md](AUTHORING_GUIDE.md) for how entries are written.

## Stack

Astro (static) · Content Collections with a Zod schema as the source of truth ·
plain CSS. Search is a zero-dependency in-page filter over the server-rendered
entry rows; there is no separate search index. The look is described in
[DESIGN.md](DESIGN.md).

## Commands

```bash
npm install
npm run dev          # local dev server
npm run validate     # gate: schema + cross-refs on every entry (CI)
npm run check:dois   # resolve every DOI via Crossref (network; set CROSSREF_MAILTO)
npm run check:links  # find dead links in the entries' text (network)
npm run check:videos # ask YouTube whether every video can still be played (network)
npm run index        # emit public/entries.json data export
npm run schema:json  # regenerate schema/entry.schema.json from the Zod schema
npm run build        # index + astro build → dist/
```

`CROSSREF_MAILTO` (optional env var / CI secret) is the contact address sent to
Crossref so DOI checks use its faster "polite pool".

## Data model

- **Source of truth:** [`schema/entry.schema.ts`](schema/entry.schema.ts) (Zod).
  [`entry.schema.json`](schema/entry.schema.json) is a generated mirror for
  non-TS tooling.
- **Schema version:** every entry is `schemaVersion: 2`. Each insight needs a
  lineage and a transfer gap, and `deployed` needs a cited robot system.
  `subfields` is derived from the insights, so don't set it.
- **Controlled vocab:** [`schema/taxonomy.ts`](schema/taxonomy.ts). `subfields`,
  `maturity`, `lineage` and `organism` are strict enums. `mechanisms` is soft
  and grouped into categories (`MECHANISM_GROUPS`). Unknown terms *warn* (they
  don't fail) so the populating agent can propose additions.
- **One entry = one file:** `src/content/entries/<slug>.mdx`. Copy
  [`_TEMPLATE.mdx`](src/content/entries/_TEMPLATE.mdx) to start.
- **Data export:** the build publishes `/entries.json`, a flattened subset of
  every entry for external tools. The site itself doesn't read it.
- **Related entries:** `relatedSlugs` is for hand-picked links only. The "See
  also" list is topped up automatically from shared mechanisms/subfields, so
  you don't need to fill it exhaustively.

## Adding an entry

1. Copy `_TEMPLATE.mdx` → `src/content/entries/<slug>.mdx` (slug =
   `<organism>-<strategy>`; filename must equal the `slug` field).
2. Fill every required field. Use taxonomy terms; add new mechanisms to
   `taxonomy.ts` if needed.
3. `npm run validate` must pass. Leave `reviewed: false` until human sign-off.

## Deployment

[`deploy.yml`](.github/workflows/deploy.yml) builds and publishes the site to
GitHub Pages on every push to `main`. It needs **Settings → Pages → Source** set
to "GitHub Actions" once.

The site is served from a sub-path, so `site` and `base` are set in
[`astro.config.mjs`](astro.config.mjs), and the dev server also runs under
`/biomimicry-robotics-db/`. All internal links and local media go through
`url()` in [`src/lib/site.ts`](src/lib/site.ts), which applies `base` — use it
for any new link or `/public` asset.
