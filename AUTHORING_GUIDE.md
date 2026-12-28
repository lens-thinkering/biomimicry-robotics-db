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
5. `references`: the biology sources. Prefer DOIs. Pictures are
   covered below.
6. Leave `reviewed: false` — Landon flips it (with `reviewedBy`/`reviewedAt`)
   after reading the entry.
7. Run `npm run validate` (must pass) and `npm run check:dois` (no broken DOIs,
   review any title mismatches) before moving on.

## Quality bar
- `explanation`: plain language, ~3-5 sentences, no jargon without a gloss.
- Cite primary research, not blog posts, where possible.
- Never invent a DOI. If you can't find a citation, leave `ref` out — the
  validator will warn, and the entry can't be marked reviewed until it's filled.

## Links in the text
When `explanation`, `roboticApplication` or `transferGap` mentions one particular
company, product, robot, project or study, link the words that name it, even if
they are vague: `A [French company](https://elwave.fr/) now sells sensors`.

- Go to the maker's own page first, then a lab or university page or an article
  with pictures, then the paper's DOI.
- Open the page and check that it is about the thing you mention.
- Link the first mention only, and don't link general words such as "small drones".
- In a DOI, write `(` as `%28` and `)` as `%29`.
- Other fields stay plain text; the validator rejects links there.
  `npm run check:links` finds dead ones.

## Pictures
Every entry needs at least one. Lead with a clear photo of the organism, ideally
doing the thing the entry is about. Add a robot photo, a close-up or a diagram
only if it helps explain the idea.

- **License:** public domain, CC0, CC BY or CC BY-SA. Not NC or ND. If a robot
  has no open photo, set `photoUrl` on its `exampleSystems` item to a lab or
  company page that shows it. Never copy or hotlink the picture itself.
- **Place:** the first item in the entry's `media` leads the page and the rest
  follow the text. Pictures of a robot application go in that insight's `media`.
- **Caption:** one or two plain sentences saying what to notice. Claim only what
  the picture shows or a source says. Name the real species if it is a relative.
- **Alt text:** what is visible, for someone who can't see it.
- **Paper figures:** only from CC BY papers, and never a figure its caption says
  was reproduced, adapted or modified from elsewhere. Avoid graphs and dense
  multi-panel figures.
- **Our diagrams:** SVG in `public/media/<slug>/`, in the style set out in
  [DESIGN.md](DESIGN.md). Draw one when a photo can't show how something works.

To find pictures: `npx tsx scripts/media/find.ts <work folder> <slug>` lays out
candidates on a numbered contact sheet, and `brief.ts` (same arguments) writes a
short text version of the entry and the list. Write your choices to
`<work folder>/picks/<slug>.json` (format in `scripts/media/_work.ts`), then run
`npx tsx scripts/media/apply.ts <work folder> <slug>`. It saves the files and
fills in size, credit, license and source, so don't type those by hand.

## Videos
Aim for at least one on every entry: the
organism itself, ideally doing the thing, or the named robot working. A good talk
or explainer is fine if that is all there is. One per place is usually
enough.

- **Source:** YouTube, posted by the people who made it (a lab, university,
  journal, museum, company, news agency or the person who filmed it). Not
  re-uploads or compilations. The video is embedded, never copied.
- **Look first:** check its still frames
  (`https://i.ytimg.com/vi/<id>/hq1.jpg`, `hq2`, `hq3`). Skip videos that are
  mostly people talking. Prefer short ones; use `start` to skip an introduction.
- **Place:** the entry's `videos` for the organism, an insight's `videos` for a
  robot.
- **Caption:** same rules as pictures.

Write choices to `<work folder>/picks/<slug>.json`, then run
`npx tsx scripts/media/apply-videos.ts <work folder> <slug>`. It fills in title,
channel and shape from YouTube. Add `seconds` (the length) to the choice yourself
if you know it. `npm run check:videos` reports any that
have been taken down.

## Batching
Work one subfield at a time (all `manipulation` entries, then `locomotion`, ...),
in batches small enough to review in one sitting (~5-8 entries).
