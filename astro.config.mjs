import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import tailwind from "@astrojs/tailwind";

// If deploying to GitHub Pages under a repo path, set `site` and `base`.
// For a user/org root or Netlify, leave `base` as "/".
export default defineConfig({
  site: "https://example.github.io",
  base: "/",
  integrations: [mdx(), tailwind()],
});
