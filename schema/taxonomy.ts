// Controlled vocabularies. EDITABLE — extend before/during bulk population.
// validate.ts warns (not errors) on unknown mechanism terms so the agent can
// propose additions; SUBFIELDS and MATURITY are hard enums (change deliberately).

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

export const MECHANISMS = [
  "adhesion",
  "compliance",
  "morphological-computation",
  "undulation",
  "echolocation",
  "camouflage",
  "gripping-grasping",
  "flapping-flight",
  "jumping",
  "tensegrity",
  "self-healing",
  "flow-sensing",
  "chemotaxis",
  "stigmergy",
  // Added during v1 bulk population (proposed by drafting agents):
  "elastic-energy-storage", // spring-like recoil: kangaroo tendon, chameleon tongue
  "rotary-propulsion", // true rotating machinery: bacterial flagellum
  "hydrofoil-propulsion", // lift-based fin/flipper thrust: tuna, penguin
  "impulsive-impact", // transient high-force slaps: basilisk water-running
  "thermoreception", // infrared/heat sensing: pit viper
  "polarization-sensing", // polarized-light vision: mantis shrimp
  "tactile-sensing", // dense active touch arrays: star-nosed mole
  "suction", // suction-based grip/attachment: chameleon tongue tip
  "interlocking-armor", // sliding plated structures: seahorse tail
  // Added during v1 bulk population, batch 2:
  "central-pattern-generator", // rhythmic neural control circuits: lamprey
  "synchronization", // pulse-coupled phase locking: firefly flashing
  "bioelectrogenesis", // stacked electrocyte voltage generation: electric eel
  "energy-harvesting", // capturing ambient energy: leaf photosynthesis
  "social-signaling", // legible communication of intent/state: dog, cuttlefish, bee dance
  "thermoregulation", // metabolic power management / torpor: hummingbird
  "hygromorphic-actuation", // humidity-driven passive shape change: pinecone
  "snap-buckling", // bistable fast shell inversion: Venus flytrap
  "functional-grading", // spatially graded material properties: bamboo, nacre
] as const;

export const MATURITY = ["concept", "lab-demo", "deployed"] as const;

export const SUBFIELD_META: Record<(typeof SUBFIELDS)[number], { label: string; blurb: string }> = {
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
