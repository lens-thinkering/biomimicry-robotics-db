import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";

const base = "/biomimicry-robotics-db"; // "" at a domain root

// Old entry slug -> new slug. Keeps links to renamed entries working.
const renamedEntries = {
  "ant-colony": "ant-pheromone-trails",
  "bamboo": "bamboo-graded-culm",
  "basilisk-lizard": "basilisk-water-running",
  "blind-cavefish": "cavefish-lateral-line",
  "cuttlefish": "cuttlefish-skin-display",
  "dog": "dog-social-gaze",
  "electric-eel": "electric-eel-electrocytes",
  "fish-school": "fish-schooling",
  "flagellated-bacterium": "bacterial-flagellar-motor",
  "harbor-seal": "harbor-seal-whiskers",
  "hummingbird": "hummingbird-torpor",
  "kangaroo": "kangaroo-tendon-hopping",
  "lamprey": "lamprey-cpg-swimming",
  "mantis-shrimp": "mantis-shrimp-polarization-vision",
  "mussel": "mussel-wet-adhesion",
  "penguin": "penguin-flipper-swimming",
  "pinecone": "pinecone-hygromorphic-scales",
  "pit-viper": "pit-viper-infrared-sensing",
  "sidewinder-snake": "sidewinder-sand-locomotion",
  "silkmoth": "silkmoth-odor-tracking",
  "slime-mold": "slime-mold-network-optimization",
  "star-nosed-mole": "star-nosed-mole-touch",
  "tree-frog": "tree-frog-wet-adhesion",
  "tuna": "tuna-thunniform-swimming",
  "venus-flytrap": "venus-flytrap-snap-trap",
};

// GitHub Pages project site: https://lens-thinkering.github.io/biomimicry-robotics-db/
// Moving to a custom domain or user/org root? Update `site` and set `base` to "".
export default defineConfig({
  site: "https://lens-thinkering.github.io",
  base: base || "/",
  redirects: Object.fromEntries(
    Object.entries(renamedEntries).map(([from, to]) => [`/entry/${from}`, `${base}/entry/${to}/`])
  ),
  integrations: [mdx()],
});
