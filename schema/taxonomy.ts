// Controlled vocabularies. EDITABLE — extend before/during bulk population.
// validate.ts warns (not errors) on unknown mechanism terms so the agent can
// propose additions; SUBFIELDS, MATURITY, LINEAGE and ORGANISMS are hard enums
// (change deliberately).

export const SUBFIELDS = [
  "manipulation",
  "locomotion",
  "sensing",
  "control",
  "structures-materials",
  "actuation",
  "energy",
  "swarm-collective",
  "human-robot-interaction",
] as const;

export type Subfield = (typeof SUBFIELDS)[number];

export const ORGANISMS = [
  "animal",
  "plant",
  "fungus",
  "protist", // v2: slime molds, amoebae, algae — previously forced into "other"
  "microbe", // bacteria / archaea
  "collective", // the behaviour belongs to a group, not an individual
  "other",
] as const;

// ─── Mechanisms (two-level) ─────────────────────────────────────────
// Every term lives in exactly one group. To add a term, put it in the group it
// belongs to — if none fits, that is a signal to reconsider (or use `tags`).
// Prefer reusing a broad existing term over minting a one-entry term; entry-
// specific detail belongs in `tags`.
export const MECHANISM_GROUPS = {
  "attachment": {
    label: "Attachment & grip",
    terms: ["adhesion", "suction", "gripping-grasping"],
  },
  "compliant-structures": {
    label: "Compliant & adaptive structures",
    terms: [
      "compliance",
      "morphological-computation",
      "tensegrity",
      "interlocking-armor",
      "functional-grading",
      "self-healing",
    ],
  },
  "propulsion": {
    label: "Propulsion & gait",
    terms: [
      "undulation",
      "flapping-flight",
      "hydrofoil-propulsion",
      "rotary-propulsion",
      "jumping",
      "impulsive-impact",
    ],
  },
  "passive-actuation": {
    label: "Stored-energy & passive actuation",
    terms: ["elastic-energy-storage", "snap-buckling", "latching", "hygromorphic-actuation"],
  },
  "sensing-modalities": {
    label: "Sensing modalities",
    terms: [
      "echolocation",
      "flow-sensing",
      "thermoreception",
      "polarization-sensing",
      "tactile-sensing",
      "vibration-sensing",
      "chemotaxis",
    ],
  },
  "energy-conversion": {
    label: "Energy conversion & management",
    terms: ["energy-harvesting", "bioelectrogenesis", "thermoregulation"],
  },
  "coordination": {
    label: "Rhythm & distributed coordination",
    terms: ["central-pattern-generator", "synchronization", "stigmergy", "decentralized-control"],
  },
  "signaling": {
    label: "Signaling & display",
    terms: ["social-signaling", "camouflage"],
  },
} as const;

export type MechanismGroup = keyof typeof MECHANISM_GROUPS;

/** Flat list of every known mechanism term (derived from the groups). */
export const MECHANISMS: readonly string[] = Object.values(MECHANISM_GROUPS).flatMap(
  (g) => g.terms
);

/** term → group key, for lookups/rendering. */
export const MECHANISM_GROUP_OF: Record<string, MechanismGroup> = Object.fromEntries(
  Object.entries(MECHANISM_GROUPS).flatMap(([group, g]) => g.terms.map((t) => [t, group]))
) as Record<string, MechanismGroup>;

// ─── Insight classification ─────────────────────────────────────────

/** How far the *robot technology* has got (independent of how bio-derived it is). */
export const MATURITY = ["concept", "lab-demo", "deployed"] as const;

/**
 * v2: how directly the robot technology descends from the biology.
 * Keeps "deployed" honest — e.g. vibratory MEMS gyros are deployed, but are an
 * *analogy* to fly halteres rather than derived from them.
 */
export const LINEAGE = ["direct", "inspired", "analogous"] as const;

export const LINEAGE_META: Record<(typeof LINEAGE)[number], { label: string; blurb: string }> = {
  direct: {
    label: "Direct",
    blurb: "Built by studying this organism; the paper/system cites it as the source.",
  },
  inspired: {
    label: "Inspired",
    blurb: "Loosely motivated by this or similar organisms; design diverges substantially.",
  },
  analogous: {
    label: "Analogous",
    blurb: "Same principle, developed independently — a convergent parallel, not a descendant.",
  },
};

export const MATURITY_META: Record<(typeof MATURITY)[number], { label: string; blurb: string }> = {
  concept: { label: "Concept", blurb: "Proposed or simulated; no physical robot yet." },
  "lab-demo": { label: "Lab demo", blurb: "Working prototype(s) in research settings." },
  deployed: { label: "Deployed", blurb: "In commercial or field use. Requires a cited system." },
};

export const SUBFIELD_META: Record<Subfield, { label: string; blurb: string }> = {
  "manipulation": { label: "Manipulation", blurb: "Grasping, dexterity, in-hand control." },
  "locomotion": { label: "Locomotion", blurb: "Walking, swimming, flying, climbing." },
  "sensing": { label: "Sensing", blurb: "Perception, tactile, chemical, flow, sonar." },
  "control": { label: "Control", blurb: "Feedback, reflexes, distributed control." },
  "structures-materials": { label: "Structures & Materials", blurb: "Body architecture, composites." },
  "actuation": { label: "Actuation", blurb: "Muscles, artificial muscle analogs." },
  "energy": { label: "Energy", blurb: "Efficiency, storage, harvesting." },
  "swarm-collective": { label: "Swarm & Collective", blurb: "Multi-agent coordination." },
  "human-robot-interaction": { label: "Human–Robot Interaction", blurb: "Safe, legible interaction." },
};
