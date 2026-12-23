// Writes the shadcn registry (public/r/) and public/llms.txt and llms-full.txt from the library's source.
// Needs the library built first, for its compiled stylesheets.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { follow, makeItem, propsOf, readmeSection, SITE } from "./registry.mjs";

const docs = fileURLToPath(new URL("../", import.meta.url));
const lib = fileURLToPath(new URL("../../../packages/anwyn/", import.meta.url));
const read = (path) => (existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : null);
const source = (path) => read(`${lib}src/${path}`);

// pieces.ts holds only data and types, so it can be turned into a module and imported.
const js = ts.transpileModule(read(`${docs}content/pieces.ts`), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
}).outputText;
const { pieces } = await import(`data:text/javascript,${encodeURIComponent(js)}`);

const slugs = Object.keys(JSON.parse(read(`${lib}package.json`)).exports)
  .filter((key) => !key.endsWith(".css") && key !== "./package.json")
  .map((key) => key.slice(2));
const order = (slug) => {
  const at = pieces.findIndex((piece) => piece.slug === slug);
  return at < 0 ? pieces.length : at;
};
slugs.sort((a, b) => order(a) - order(b));

const missing = new Set();
const built = slugs.map((slug) => {
  const entry = ["index.ts", "index.tsx"].map((name) => `${slug}/${name}`).find((path) => source(path) !== null);
  if (!entry) throw new Error(`${slug}: exported, but has no src/${slug}/index.ts`);
  const { files, dependencies } = follow(entry, source);
  const folders = new Set([...files.keys()].map((path) => path.split("/")[0]));
  const styles = [...folders]
    .filter((folder) => existsSync(`${lib}src/${folder}/${folder}.css`))
    .flatMap((folder) => {
      const css = read(`${lib}dist/${folder}.css`);
      if (css === null) missing.add(folder);
      return css === null ? [] : [[folder, css]];
    });
  const known = pieces.find((piece) => piece.slug === slug);
  const title = known?.name ?? slug[0].toUpperCase() + slug.slice(1).replaceAll("-", " ");
  const description = known?.blurb ?? "";
  return { slug, styles, item: makeItem({ name: slug, title, description, files, dependencies, styles }) };
});

if (missing.size) {
  console.error(
    `No compiled stylesheet in packages/anwyn/dist for: ${[...missing].join(", ")}. Run npm run build -w anwyn first.`,
  );
  process.exit(1);
}

const out = `${docs}public/r/`;
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const json = (name, value) => writeFileSync(`${out}${name}.json`, `${JSON.stringify(value, null, 2)}\n`);
for (const { slug, item } of built) json(slug, item);
json("registry", {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "anwyn",
  homepage: SITE,
  items: built.map(({ item }) => ({
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies,
    files: item.files.map(({ path, type, target }) => ({ path, type, target })),
  })),
});

const intro = `# Anwyn

> A tiny UI library of quiet, crafted effects for React. Each component is its own import, so you only ship what you use.

Anwyn needs React 19 or later.

## Install

\`\`\`sh
npm i anwyn
\`\`\`

Or copy a component's source into your project with shadcn:

\`\`\`sh
npx shadcn@latest add ${SITE}/r/navbar.json
\`\`\`

## Styles

Each component has its own stylesheet. Import it beside the component, such as \`import "anwyn/navbar.css";\` (the rose needs none). If you copied the source with shadcn, import the copied file instead, such as \`import "@/components/anwyn/navbar/navbar.css";\`.

## Theming

Restyle a component by setting its CSS variables, named \`--anwyn-<component>-*\`. Themed components take a \`theme\` prop: "auto" (the default) follows the system, or set "light" or "dark". Page styles are never reset, and every class is prefixed \`anwyn-\`.
`;
const list = built.map(({ slug, item }) => `- [${item.title}](${SITE}/${slug}): ${item.description}`).join("\n");
writeFileSync(`${docs}public/llms.txt`, `${intro}\n## Components\n\n${list}\n`);

const readme = read(`${lib}README.md`);
const full = built.map(({ slug, item }) => {
  const types = source(`${slug}/types.ts`);
  return [
    `## ${item.title}`,
    item.description,
    `${SITE}/${slug}`,
    readmeSection(readme, slug),
    types && `Props:\n\n\`\`\`ts\n${propsOf(types)}\n\`\`\``,
  ]
    .filter(Boolean)
    .join("\n\n");
});
writeFileSync(`${docs}public/llms-full.txt`, `${intro}\n${full.join("\n\n")}\n`);

console.log(`registry: ${built.length} pieces, llms.txt and llms-full.txt`);
