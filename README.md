# Biomimicry → Robotics Database

A browsable, searchable static site mapping biological examples to robotics
subfields. Each entry carries **structured engineering insights** (`principle →
roboticApplication → maturity`) aimed at roboticists, not just nature trivia.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the design and
[AUTHORING_GUIDE.md](AUTHORING_GUIDE.md) for how entries are written.

## Stack

Astro (static) · Content Collections with a Zod schema as the source of truth ·
Tailwind · Pagefind for full-text search.

## Commands

```bash
npm install
npm run dev        # local dev server
npm run validate   # gate: schema + cross-refs on every entry (CI)
npm run index      # emit public/entries.json search index
npm run schema:json# regenerate schema/entry.schema.json from the Zod schema
npm run build      # astro build + pagefind index
```

## Data model

- **Source of truth:** [`schema/entry.schema.ts`](schema/entry.schema.ts) (Zod).
  [`entry.schema.json`](schema/entry.schema.json) is a generated mirror for
  non-TS tooling.
- **Controlled vocab:** [`schema/taxonomy.ts`](schema/taxonomy.ts). `subfields`
  and `maturity` are strict enums; `mechanisms` is soft — unknown terms *warn*
  (not fail) so the populating agent can propose additions.
- **One entry = one file:** `src/content/entries/<slug>.mdx`. Copy
  [`_TEMPLATE.mdx`](src/content/entries/_TEMPLATE.mdx) to start.

## Adding an entry

1. Copy `_TEMPLATE.mdx` → `src/content/entries/<slug>.mdx` (slug = kebab-case of
   the common name; filename must equal the `slug` field).
2. Fill every required field. Use taxonomy terms; add new mechanisms to
   `taxonomy.ts` if needed.
3. `npm run validate` must pass. Leave `reviewed: false` until human sign-off.
