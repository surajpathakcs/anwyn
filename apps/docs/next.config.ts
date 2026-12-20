import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // Use the library's source rather than its built dist/, so edits to it
    // reload live. Matching paths in tsconfig.json give the same to types.
    resolveAlias: {
      "anwyn/reading-line.css": "../../packages/anwyn/src/reading-line/reading-line.css",
      "anwyn/reading-line": "../../packages/anwyn/src/reading-line/index.tsx",
      "anwyn/rose": "../../packages/anwyn/src/rose/index.tsx",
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
