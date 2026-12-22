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
      "anwyn/holo-card.css": "../../packages/anwyn/src/holo-card/holo-card.css",
      "anwyn/holo-card": "../../packages/anwyn/src/holo-card/index.tsx",
      "anwyn/dust.css": "../../packages/anwyn/src/dust/dust.css",
      "anwyn/dust": "../../packages/anwyn/src/dust/index.tsx",
      "anwyn/develop.css": "../../packages/anwyn/src/develop/develop.css",
      "anwyn/develop": "../../packages/anwyn/src/develop/index.tsx",
      "anwyn/pond.css": "../../packages/anwyn/src/pond/pond.css",
      "anwyn/pond": "../../packages/anwyn/src/pond/index.tsx",
      "anwyn/letter.css": "../../packages/anwyn/src/letter/letter.css",
      "anwyn/letter": "../../packages/anwyn/src/letter/index.tsx",
      "anwyn/sundial.css": "../../packages/anwyn/src/sundial/sundial.css",
      "anwyn/sundial": "../../packages/anwyn/src/sundial/index.tsx",
      "anwyn/lit-text.css": "../../packages/anwyn/src/lit-text/lit-text.css",
      "anwyn/lit-text": "../../packages/anwyn/src/lit-text/index.tsx",
      "anwyn/anatomy.css": "../../packages/anwyn/src/anatomy/anatomy.css",
      "anwyn/anatomy": "../../packages/anwyn/src/anatomy/index.tsx",
    },
    rules: {
      "*.css": {
        // Last one runs first: see tailwind-variant-loader.mjs for why it is needed.
        loaders: ["@tailwindcss/turbopack", "./tailwind-variant-loader.mjs"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
