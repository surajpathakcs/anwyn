import { defineConfig } from "tsup";
import pkg from "./package.json" with { type: "json" };

// Kept by the minifier (it starts with /*!), so the copyright notice the MIT
// licence requires travels with every copy of the built code.
const notice = `/*! anwyn v${pkg.version} | MIT License | (c) Suraj Pathak | https://github.com/surajpathakcs/anwyn */`;

// One entry per component, so importing one never pulls in the others. Small private helpers
// shared by several (src/internal) are split into dist/_chunks and loaded only by the entries
// that use them. Each entry's "use client" line is kept at the top of its file (checked by
// scripts/check-dist.mjs).
export default defineConfig({
  entry: {
    "reading-line": "src/reading-line/index.tsx",
    rose: "src/rose/index.tsx",
    "holo-card": "src/holo-card/index.tsx",
    dust: "src/dust/index.tsx",
    develop: "src/develop/index.tsx",
    pond: "src/pond/index.tsx",
    letter: "src/letter/index.tsx",
    sundial: "src/sundial/index.tsx",
    "lit-text": "src/lit-text/index.tsx",
    anatomy: "src/anatomy/index.tsx",
  },
  format: ["esm"],
  target: "es2020",
  dts: true,
  sourcemap: true,
  minify: true,
  splitting: true,
  external: ["react", "react-dom"],
  banner: { js: notice },
  esbuildOptions(options) {
    options.chunkNames = "_chunks/[name]-[hash]";
  },
});
