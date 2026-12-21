import { defineConfig } from "tsup";
import pkg from "./package.json" with { type: "json" };

// Kept by the minifier (it starts with /*!), so the copyright notice the MIT
// licence requires travels with every copy of the built code.
const notice = `/*! anwyn v${pkg.version} | MIT License | (c) Suraj Pathak | https://github.com/surajpathakcs/anwyn */`;

// One entry per component, so importing one never pulls in the others.
// Each component's "use client" line is kept at the top of its file.
export default defineConfig({
  entry: {
    "reading-line": "src/reading-line/index.tsx",
    rose: "src/rose/index.tsx",
    "holo-card": "src/holo-card/index.tsx",
  },
  format: ["esm"],
  target: "es2020",
  dts: true,
  sourcemap: true,
  minify: true,
  external: ["react", "react-dom"],
  banner: { js: notice },
});
