import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { defineConfig } from "tsup";
import pkg from "./package.json" with { type: "json" };
import { pieces } from "./scripts/pieces.mjs";
import { writeTypeEntries } from "./scripts/type-entries.mjs";

// Kept by the minifier (it starts with /*!), so the copyright notice our
// licence requires travels with every copy of the built code.
const notice = `/*! anwyn v${pkg.version} | MIT + Commons Clause, see LICENSE | (c) Suraj Pathak | https://github.com/surajpathakcs/anwyn */`;

// One entry per component, so importing one never pulls in the others. Small private helpers
// shared by several (src/internal) are split into dist/_chunks and loaded only by the entries
// that use them. Each entry's "use client" line is kept at the top of its file (checked by
// scripts/check-dist.mjs).
export default defineConfig({
  entry: Object.fromEntries(pieces.map(({ name, entry }) => [name, entry])),
  format: ["esm"],
  target: "es2020",
  dts: { entry: writeTypeEntries() },
  sourcemap: true,
  minify: true,
  splitting: true,
  external: ["react", "react-dom"],
  banner: { js: notice },
  esbuildOptions(options) {
    options.chunkNames = "_chunks/[name]-[hash]";
  },
  // The Globe's photographs are modules. A source map would carry each of them a second time.
  onSuccess: () => {
    for (const file of readdirSync("dist/_chunks")) {
      if (!file.endsWith(".map")) continue;
      const map = JSON.parse(readFileSync(`dist/_chunks/${file}`, "utf8")) as { sources: string[] };
      if (map.sources.length === 0 || !map.sources.every((source) => source.includes("globe/photo/"))) continue;
      writeFileSync(`dist/_chunks/${file}`, JSON.stringify({ ...map, sourcesContent: map.sources.map(() => null) }));
    }
    return Promise.resolve();
  },
});
