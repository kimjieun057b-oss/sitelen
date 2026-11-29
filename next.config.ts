import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Lighthouse (and chrome-launcher, its companion) relies on Node-style
  // dynamic `import()` of its own config/audit files, which Turbopack can't
  // statically bundle. Running them as real Node requires instead of bundling.
  // @axe-core/playwright reads its bundled axe-core source from disk and
  // injects it into the page verbatim; Turbopack bundling that read corrupts
  // the script (observed as a page-side "ReferenceError: module is not
  // defined" when axe.analyze() runs), so it's excluded too.
  serverExternalPackages: ["lighthouse", "chrome-launcher", "@axe-core/playwright", "axe-core"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
