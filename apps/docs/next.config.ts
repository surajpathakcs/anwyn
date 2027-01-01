import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";
import { pieces } from "../../packages/anwyn/scripts/pieces.mjs";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The pictures are retaken under the same names, so a browser asks again before long instead of mixing old and new.
  images: { minimumCacheTTL: 60 },
  // Every component's page as plain text, for AI agents: /select.md.
  rewrites: async () => [{ source: "/:slug([a-z-]+).md", destination: "/md/:slug.md" }],
  headers: async () => [
    // Demos with made-up names and prices, which mustn't be taken for Anwyn's own, and the files people install.
    ...["/templates/:path+", "/r/:path*"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex" }],
    })),
    // The plain text is the same page again.
    {
      source: "/:slug([a-z-]+).md",
      headers: [{ key: "Link", value: '<https://anwyn.surajpathak.com/:slug>; rel="canonical"' }],
    },
  ],
  redirects: async () => [{ source: "/sections/compose", destination: "/composer", permanent: true }],
  // This computer's own addresses, so the dev server also answers a phone on the same Wi-Fi.
  allowedDevOrigins: Object.values(networkInterfaces())
    .flatMap((all) => all ?? [])
    .filter(({ family, internal }) => family === "IPv4" && !internal)
    .map(({ address }) => address),
  turbopack: {
    // Use the library's source rather than its built dist/, so edits to it
    // reload live. Matching paths in tsconfig.json give the same to types.
    resolveAlias: Object.fromEntries(
      pieces.flatMap(({ name, entry, css }) => [
        ...(css ? [[`anwyn/${name}.css`, `../../packages/anwyn/${css}`]] : []),
        [`anwyn/${name}`, `../../packages/anwyn/${entry}`],
      ]),
    ),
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
