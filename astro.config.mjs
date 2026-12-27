import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";

const base = "/biomimicry-robotics-db"; // "" at a domain root

// Old entry slug -> new slug. Keeps links to renamed entries working.
const renamedEntries = {
  "basilisk-lizard": "basilisk-water-running",
  "flagellated-bacterium": "bacterial-flagellar-motor",
  "kangaroo": "kangaroo-tendon-hopping",
  "lamprey": "lamprey-cpg-swimming",
  "mussel": "mussel-wet-adhesion",
  "penguin": "penguin-flipper-swimming",
  "sidewinder-snake": "sidewinder-sand-locomotion",
  "tree-frog": "tree-frog-wet-adhesion",
  "tuna": "tuna-thunniform-swimming",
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
