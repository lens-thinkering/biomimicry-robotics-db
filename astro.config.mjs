import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import tailwind from "@astrojs/tailwind";

// GitHub Pages project site: https://lens-thinkering.github.io/biomimicry-robotics-db/
// Moving to a custom domain or user/org root? Update `site` and set `base` to "/".
export default defineConfig({
  site: "https://lens-thinkering.github.io",
  base: "/biomimicry-robotics-db",
  integrations: [mdx(), tailwind()],
});
