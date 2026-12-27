# Authoring Guide — for the population agent

Goal: create validated, **reviewable** entries. ONE entry = ONE file in
`src/content/entries/<slug>.mdx`. Every entry sets
`schemaVersion: 2`; see [`gecko-adhesion.mdx`](src/content/entries/gecko-adhesion.mdx)
for a complete worked example.

## What an entry is
**One organism × one strategy.** If an organism has two unrelated tricks (e.g.
the mantis shrimp's polarization vision and its smashing club), write two
entries. Slug = `<organism>-<strategy or specialised structure>`:
`gecko-adhesion`, `octopus-arm`, `tuna-thunniform-swimming` — not `tuna`.

## Process per entry
1. Copy `_TEMPLATE.mdx` to `<slug>.mdx`.
2. Fill every required frontmatter field (see `schema/entry.schema.ts`).
   Do **not** set `subfields` — it is derived from the insights, and
   the validator rejects it.
3. `mechanisms` must use terms from `MECHANISM_GROUPS` in `schema/taxonomy.ts`.
   Prefer an existing broad term; put specifics in `tags`. A genuinely new
   mechanism goes into the group it belongs to, in the same PR, with a note why.
4. Each `insights[]` item must be concrete and roboticist-facing:
   - `maturity` — how far the **robot technology** has got.
     `deployed` = commercial or field use, and needs a cited system.
   - `lineage` — how directly that technology descends from **this** organism:
     `direct` (the robot paper cites it as the source), `inspired` (loosely
     motivated, design diverges), `analogous` (same principle, developed
     independently). When unsure between two, pick the weaker one.
   - `transferGap` — what still stops this working in robots (materials,
     scale, control, cost, robustness…). This is the most useful sentence for a
     roboticist; be specific.
   - `exampleSystems` — real, named robots or products, each with a `ref`
     (paper with DOI) for the **robotics** claim. Don't list algorithms or
     non-robot products as systems.
5. `references`: the biology sources. Prefer DOIs. Every media item needs
   `credit` + `license`.
6. Leave `reviewed: false` — Landon flips it (with `reviewedBy`/`reviewedAt`)
   after reading the entry.
7. Run `npm run validate` (must pass) and `npm run check:dois` (no broken DOIs,
   review any title mismatches) before moving on.

## Quality bar
- `explanation`: plain language, ~3-5 sentences, no jargon without a gloss.
- Cite primary research, not blog posts, where possible.
- Never invent a DOI. If you can't find a citation, leave `ref` out — the
  validator will warn, and the entry can't be marked reviewed until it's filled.
- No image whose license you can't name. Use credit-only/hotlink if unsure and flag it.

## Batching
Work one subfield at a time (all `manipulation` entries, then `locomotion`, ...),
in batches small enough to review in one sitting (~5-8 entries).
