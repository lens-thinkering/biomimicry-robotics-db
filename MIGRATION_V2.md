# Schema v2 migration plan

**Status:** plan approved 2026-12-26. All 124 entries are now v2. Only the
contract step (last section) is left.

- [x] Manipulation: `chameleon-tongue`, `elephant-trunk`, `gecko-adhesion`,
  `mussel-wet-adhesion`, `octopus-arm`, `raptor-talon`, `seahorse-tail`,
  `tree-frog-wet-adhesion` (migrated; Landon's review pending)
- [x] Locomotion: `basilisk-water-running`, `cockroach-running`,
  `bacterial-flagellar-motor`, `kangaroo-tendon-hopping`, `lamprey-cpg-swimming`,
  `penguin-flipper-swimming`, `sidewinder-sand-locomotion`,
  `tuna-thunniform-swimming` (migrated; Landon's review pending)
- [x] Sensing: `bat-echolocation`, `cavefish-lateral-line`,
  `harbor-seal-whiskers`, `mantis-shrimp-polarization-vision`,
  `pit-viper-infrared-sensing`, `silkmoth-odor-tracking`,
  `star-nosed-mole-touch` (migrated; Landon's review pending)
- [x] Control / swarm: `ant-pheromone-trails`, `firefly-synchronization`,
  `fish-schooling`, `fruit-fly-haltere`, `honeybee-waggle`,
  `slime-mold-network-optimization`, `termite-mound` (migrated; Landon's review
  pending)
- [x] Structures / actuation / energy: `abalone-shell`, `bamboo-graded-culm`,
  `electric-eel-electrocytes`, `hummingbird-torpor`, `leaf-photosynthesis`,
  `pinecone-hygromorphic-scales`, `skeletal-muscle`, `spider-silk`,
  `venus-flytrap-snap-trap` (migrated; Landon's review pending)
- [x] HRI: `cuttlefish-skin-display`, `dog-social-gaze` (migrated; Landon's
  review pending)

Delete this file once the contract step (last section) is done.

## What v2 changes (per entry)

| Change | v1 | v2 |
|---|---|---|
| `schemaVersion` | absent (= 1) | `2` |
| `subfields` | authored | **removed** — derived from `insights[].subfield` |
| `insights[].lineage` | — | required: `direct` / `inspired` / `analogous` |
| `insights[].transferGap` | — | required |
| `insights[].exampleSystems` | strings | objects `{ name, org?, year?, ref? }` |
| `deployed` maturity | unchecked | needs ≥1 system with a `ref` |
| `reviewed: true` | boolean only | also needs `reviewedBy`, `reviewedAt`, and a `ref` on every system |
| `organism` | no protist | adds `protist` |

## Proposed slug renames (granularity rule)

Rule: `<organism>-<strategy or specialised structure>`. Slugs that already
name a structure (`octopus-arm`, `raptor-talon`, `fruit-fly-haltere` …) stay as
they are. The site is live, so every rename
also needs a line in `renamedEntries` in `astro.config.mjs`. `relatedSlugs`
pointing at a renamed slug get updated in the same batch.

| Current | Proposed |
|---|---|
| `ant-colony` | `ant-pheromone-trails` |
| `bamboo` | `bamboo-graded-culm` |
| `basilisk-lizard` | `basilisk-water-running` |
| `blind-cavefish` | `cavefish-lateral-line` |
| `cuttlefish` | `cuttlefish-skin-display` |
| `dog` | `dog-social-gaze` |
| `electric-eel` | `electric-eel-electrocytes` |
| `fish-school` | `fish-schooling` |
| `flagellated-bacterium` | `bacterial-flagellar-motor` |
| `harbor-seal` | `harbor-seal-whiskers` |
| `hummingbird` | `hummingbird-torpor` |
| `kangaroo` | `kangaroo-tendon-hopping` |
| `lamprey` | `lamprey-cpg-swimming` |
| `mantis-shrimp` | `mantis-shrimp-polarization-vision` (club strike = future separate entry) |
| `mussel` | `mussel-wet-adhesion` |
| `penguin` | `penguin-flipper-swimming` |
| `pinecone` | `pinecone-hygromorphic-scales` |
| `pit-viper` | `pit-viper-infrared-sensing` |
| `sidewinder-snake` | `sidewinder-sand-locomotion` |
| `silkmoth` | `silkmoth-odor-tracking` |
| `slime-mold` | `slime-mold-network-optimization` |
| `star-nosed-mole` | `star-nosed-mole-touch` |
| `tree-frog` | `tree-frog-wet-adhesion` |
| `tuna` | `tuna-thunniform-swimming` |
| `venus-flytrap` | `venus-flytrap-snap-trap` |

Unchanged: `abalone-shell`, `bat-echolocation`, `chameleon-tongue`,
`cockroach-running`, `elephant-trunk`, `firefly-synchronization`,
`fruit-fly-haltere`, `gecko-adhesion`, `honeybee-waggle`, `leaf-photosynthesis`,
`octopus-arm`, `raptor-talon`, `seahorse-tail`, `skeletal-muscle`,
`spider-silk`, `termite-mound`.

## Re-check during migration

**Questionable mechanism tags.** Fix these in the batch that touches the entry:
- `slime-mold`: `chemotaxis` → network reinforcement/pruning. Probably needs a
  new `adaptive-network` term under *coordination*. Also `organism: other` →
  `protist`.
- `self-healing` on `abalone-shell`, `leaf-photosynthesis`, `spider-silk`:
  likely wrong. Check what the entry actually claims.
- `fruit-fly-haltere`: `tactile-sensing` → this is inertial mechanosensing,
  not touch. Consider renaming the term to `mechanosensing`.

**Insights marked `deployed`.** Each needs a cited system and an honest `lineage`:

| Entry | Insight | Concern |
|---|---|---|
| `ant-colony` | control | ACO is deployed in *software* routing, not robot fleets → likely `lab-demo` |
| `cockroach-running` | locomotion | RHex: check whether it counts as fielded/commercial |
| `fruit-fly-haltere` | sensing | MEMS vibratory gyros are deployed, but likely `analogous`, not derived from halteres |
| `lamprey` | control | CPG controllers: deployed where? Likely `lab-demo` |
| `skeletal-muscle` | actuation | McKibben / Festo fluidic muscles are commercial → `deployed`, `inspired` |

**Systems that aren't robots.** `exampleSystems` on `ant-colony` and
`slime-mold` list algorithms. Move them into `roboticApplication` text or
replace them with real robot systems.

## Batches

One subfield at a time, ~5-8 entries per batch, so each batch can be reviewed
in one sitting. Each batch:

1. Migrate the entries: v2 fields, rename the slug, fix the issues above.
2. Find a citation for every robot system. Never invent a DOI. Leave out
   `ref` if there's no source.
3. `npm run validate` and `npm run check:dois` must be clean. Fix any title
   mismatches.
4. Landon reviews and flips `reviewed` with `reviewedBy`/`reviewedAt`.

Order: manipulation → locomotion → sensing → control/swarm → structures/actuation/energy → HRI.

## Contract step (after all entries are v2)

- Make `lineage` and `transferGap` required, make `exampleSystems` object-only,
  and drop `subfields` from `entryObject` in `schema/entry.schema.ts`.
- Remove the v1 branch of `versionRules`, plus `systemsOf`'s string case.
- Decide whether `schemaVersion` stays (it's useful for a future v3).
- `npm run schema:json`, then delete this file.
