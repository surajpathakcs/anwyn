// Writes content/facts.json: what the docs say about each piece's size and tests, measured rather than typed.
// Needs the library built first. A size is one import of the piece in an app that has React already: its code and all
// it shares, minified, with its stylesheet, both gzipped. What a piece loads later, on its own, is not in it.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

const docs = fileURLToPath(new URL("../", import.meta.url));
const lib = fileURLToPath(new URL("../../../packages/anwyn/", import.meta.url));
const pkg = JSON.parse(readFileSync(`${lib}package.json`, "utf8"));
const slugs = Object.keys(pkg.exports)
  .filter((key) => !key.endsWith(".css") && key !== "./package.json")
  .map((key) => key.slice(2))
  .sort();

const gzipped = (content) => gzipSync(content, { level: 9 }).length;

async function sizeOf(slug) {
  const entry = `${lib}dist/${slug}.js`;
  if (!existsSync(entry)) throw new Error(`${slug} isn't built. Run npm run build -w anwyn first.`);
  const { metafile, outputFiles } = await build({
    entryPoints: [entry],
    outdir: "out",
    bundle: true,
    splitting: true,
    format: "esm",
    minify: true,
    metafile: true,
    write: false,
    external: ["react", "react-dom", "react/jsx-runtime"],
    logLevel: "error",
  });
  // The entry and what it imports at once; a dynamic import() waits until it's wanted.
  const outputs = Object.entries(metafile.outputs);
  const wanted = new Set();
  const visit = (path) => {
    if (wanted.has(path)) return;
    wanted.add(path);
    for (const { path: next, kind, external } of metafile.outputs[path].imports)
      if (kind === "import-statement" && !external) visit(next);
  };
  visit(outputs.find(([, output]) => output.entryPoint)[0]);
  const names = new Set([...wanted].map((path) => basename(path)));
  const code = outputFiles
    .filter((file) => names.has(basename(file.path)))
    .reduce((sum, file) => sum + gzipped(file.contents), 0);
  const css = `${lib}dist/${slug}.css`;
  return code + (existsSync(css) ? gzipped(readFileSync(css)) : 0);
}

/** Tests as written. One written in a loop counts once, so the true number is never lower. */
const testsIn = (path) => (readFileSync(path, "utf8").match(/^\s*(?:test|it)\(/gm) ?? []).length;
const filesIn = (folder, end) =>
  readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(end))
    .map((path) => `${folder}/${path}`);
const count = (paths) => paths.reduce((sum, path) => sum + testsIn(path), 0);

const entries = await Promise.all(
  slugs.map(async (slug) => {
    const own = count(filesIn(`${lib}src/${slug}`, ".test.ts").concat(filesIn(`${lib}src/${slug}`, ".test.tsx")));
    const page = `${lib}test/browser/${slug}.browser.test.ts`;
    return [slug, { size: await sizeOf(slug), tests: own + (existsSync(page) ? testsIn(page) : 0) }];
  }),
);

const facts = {
  version: pkg.version,
  dependencies: Object.keys(pkg.dependencies ?? {}).length,
  tests: {
    logic: count(filesIn(`${lib}src`, ".node.test.ts")),
    server: count(filesIn(`${lib}src`, ".ssr.test.tsx")),
    page: count(filesIn(`${lib}src`, ".dom.test.tsx")),
    browser: count(filesIn(`${lib}test/browser`, ".browser.test.ts")),
  },
  pieces: Object.fromEntries(entries),
};
writeFileSync(`${docs}content/facts.json`, `${JSON.stringify(facts, null, 2)}\n`);
console.log(`facts: ${slugs.length} pieces, ${Object.values(facts.tests).reduce((a, b) => a + b)} tests`);
