# Authoring Guide — for the bulk-population agent

Goal: create many validated entries. ONE entry = ONE file in `src/content/entries/<slug>.mdx`.

## Process per entry
1. Copy `_TEMPLATE.mdx` to `<slug>.mdx` (slug = lowercase-kebab of common name).
2. Fill every required frontmatter field (see schema/entry.schema.ts).
3. `subfields` and `mechanisms` MUST use terms from schema/taxonomy.ts. Need a new
   mechanism? Add it to taxonomy.ts MECHANISMS in the same PR and note why.
4. Each `insights[]` item must be concrete and roboticist-facing — name real robot
   systems in `exampleSystems` when they exist. Set `maturity` honestly.
5. `references`: prefer a DOI. Every media item needs `credit` + `license`.
6. Leave `reviewed: false` — Landon flips it after human check.
7. Run `npm run validate` — must pass before moving on.

## Quality bar
- `explanation`: plain language, ~3-5 sentences, no jargon without a gloss.
- Cite primary research, not blog posts, where possible.
- No image whose license you can't name. Use credit-only/hotlink if unsure and flag it.

## Batching
Work one subfield at a time (all `manipulation` entries, then `locomotion`, ...).
Target ~15-30 entries per subfield for v1.
