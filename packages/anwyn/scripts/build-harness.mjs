// Bundles test/browser/harness.tsx (React + the built dist/ entries) for the browser smoke tests.
import { build } from "esbuild";

await build({
  entryPoints: ["test/browser/harness.tsx"],
  bundle: true,
  format: "esm",
  target: "es2022",
  jsx: "automatic",
  outfile: "test/browser/dist/harness.js",
  define: { "process.env.NODE_ENV": '"development"' },
  sourcemap: "inline",
  logLevel: "warning",
});
