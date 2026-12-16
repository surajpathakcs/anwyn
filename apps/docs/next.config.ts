import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // Use the library's source rather than its built dist/, so edits to it
    // reload live. Matching paths in tsconfig.json give the same to types.
    resolveAlias: {
      "seren/reading-line.css": "../../packages/seren/src/reading-line/reading-line.css",
      "seren/reading-line": "../../packages/seren/src/reading-line/index.tsx",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
