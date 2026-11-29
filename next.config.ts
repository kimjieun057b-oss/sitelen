import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Lighthouse (and chrome-launcher, its companion) relies on Node-style
  // dynamic `import()` of its own config/audit files, which Turbopack can't
  // statically bundle. Running them as real Node requires instead of bundling.
  serverExternalPackages: ["lighthouse", "chrome-launcher"],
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
