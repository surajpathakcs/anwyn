// Writes the shadcn registry (public/r/) public/md/, and public/llms.txt and llms-full.txt from the library's source.
// Needs the library built first, for its compiled stylesheets.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import {
  follow,
  makeApp,
  makeBackend,
  makeItem,
  makeConnector,
  makeTemplate,
  makeSection,
  makeStarter,
  makeStarterBackend,
  propsOf,
  readmeSection,
  settingsOf,
  SITE,
} from "./registry.mjs";

const docs = fileURLToPath(new URL("../", import.meta.url));
const lib = fileURLToPath(new URL("../../../packages/anwyn/", import.meta.url));
const read = (path) => (existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : null);
const source = (path) => read(`${lib}src/${path}`);

/** The files in content/ hold only data and types, so they can be turned into modules and imported. */
const contentOf = (name) => {
  const js = ts.transpileModule(read(`${docs}content/${name}.ts`), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
  }).outputText;
  return import(`data:text/javascript,${encodeURIComponent(js)}`);
};
const { pieces } = await contentOf("pieces");
const { templates } = await contentOf("templates");
const { connectors, emailSettings, routes, sections } = await contentOf("sections");

const slugs = Object.keys(JSON.parse(read(`${lib}package.json`)).exports)
  .filter((key) => !key.endsWith(".css") && key !== "./package.json")
  .map((key) => key.slice(2));
const order = (slug) => {
  const at = pieces.findIndex((piece) => piece.slug === slug);
  return at < 0 ? pieces.length : at;
};
slugs.sort((a, b) => order(a) - order(b));

const missing = new Set();
const building = slugs.map(async (slug) => {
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
  return { slug, styles, item: await makeItem({ name: slug, title, description, files, dependencies, styles }) };
});
const built = await Promise.all(building);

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
const blocks = sections.map(({ slug, name, blurb }) =>
  makeSection({ slug, title: name, description: blurb, source: (name) => read(`${docs}sections/${name}`) }),
);
const connects = connectors.map((connector) =>
  makeConnector({
    slug: connector.slug,
    title: connector.name,
    section: connector.for,
    env: emailSettings,
    source: (name) => read(`${docs}connectors/${name}`),
  }),
);
const calls = routes.map((route) =>
  makeConnector({
    slug: route.slug,
    title: route.name,
    section: route.for,
    env: route.env,
    dependencies: route.dependencies,
    source: (name) => read(`${docs}connectors/${name}`),
  }),
);
/** The templates that are whole apps: their pages are in app/templates, and the rest in a folder of their own. */
const pathsIn = (folder) =>
  readdirSync(folder, { recursive: true, encoding: "utf8" })
    .map((path) => path.replaceAll("\\", "/"))
    .filter((path) => path.endsWith(".tsx"))
    .sort();
const partsIn = (folder) =>
  readdirSync(folder)
    .filter((file) => /\.tsx?$/.test(file) && !file.includes(".test."))
    .sort();
/** What `makeApp` takes of one: its pages, its other files, and how to read them. */
const appIn = (slug, app) => ({
  slug: app,
  pages: pathsIn(`${docs}app/templates/${slug}/`),
  files: partsIn(`${docs}${app}`),
  page: (path) => read(`${docs}app/templates/${slug}/${path}`),
  file: (path) => read(`${docs}${app}/${path}`),
});
const apps = templates
  .filter(({ slug, app }) => app && slug !== "starter")
  .map(({ slug, name, blurb, app }) => makeApp({ ...appIn(slug, app), title: name, description: blurb }));
const { name: starterName, blurb: starterBlurb } = templates.find(({ slug }) => slug === "starter");
const starter = makeStarter({
  ...appIn("starter", "starter"),
  account: appIn("account", "account"),
  title: starterName,
  description: starterBlurb,
  docs: `Run your project and open /. Sign up with any address: the code is shown on the page. Your name and photograph are in components/account/base.ts, your plans in components/account/plans.ts, and the guide is at ${SITE}/starter.`,
});
const whole = templates
  .filter(({ copies }) => copies)
  .map(({ slug, name, blurb }) => {
    const folder = `${docs}app/templates/${slug}/`;
    const files = readdirSync(folder).sort();
    return makeTemplate({ slug, title: name, description: blurb, files, file: (path) => read(`${folder}${path}`) });
  });
const accountPlans = ["SOLO", "TEAM", "STUDIO"].flatMap((plan) => [`${plan}_MONTH`, `${plan}_YEAR`]);
const accountBackend = makeBackend({
  app: "account",
  title: "Sign-up to paid, on Better Auth and Stripe",
  description:
    "The real backend for the account pages: codes by email, passwords, changing the email, companies, invites and payments.",
  dependencies: ["better-auth", "@better-auth/passkey", "stripe"],
  env: [
    "BETTER_AUTH_SECRET",
    "BETTER_AUTH_URL",
    "RESEND_API_KEY",
    "EMAIL_FROM",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    ...accountPlans.map((name) => `STRIPE_PRICE_${name}`),
  ],
  files: readdirSync(`${docs}connectors/account`).sort(),
  file: (name) => read(`${docs}connectors/account/${name}`),
});
const starterBackend = makeStarterBackend(accountBackend, {
  session: read(`${docs}starter/server/session.txt`),
  proxy: read(`${docs}starter/server/proxy.txt`),
  who: read(`${docs}starter/server/who.txt`),
});
const ready = [starter, starterBackend, ...apps, accountBackend, ...whole];
const items = [...built.map(({ item }) => item), ...blocks, ...connects, ...calls, ...ready];
for (const item of items) json(item.name, item);
json("registry", {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "anwyn",
  homepage: SITE,
  items: items.map((item) => ({
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies,
    registryDependencies: item.registryDependencies,
    files: item.files.map(({ path, type, target }) => ({ path, type, target })),
  })),
});

const intro = `# Anwyn

> React components for real products. Loading, errors, trying again and empty states are already designed, by touch and by keyboard. Each component is its own import, so you only ship what you use.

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

Each component has its own stylesheet. Import it beside the component, such as \`import "anwyn/navbar.css";\` (the rose needs none). If you copied the source with shadcn, a component brings its styles with it.

## Theming

Tailwind classes and your own CSS work on the outside of a component through \`className\`. If you don't use Tailwind, put your page's reset in \`@layer base\`, or it will also reset the components' padding. For the parts inside, set the component's CSS variables, named \`--anwyn-<component>-*\`. Themed components take a \`theme\` prop: "auto" (the default) follows your site's own switch, or else the visitor's system setting, or set "light" or "dark". Page styles are never reset, and every class is prefixed \`anwyn-\`.
`;
const list = built.map(({ slug, item }) => `- [${item.title}](${SITE}/${slug}): ${item.description}`).join("\n");
writeFileSync(
  `${docs}public/llms.txt`,
  `${intro}\n## Components\n\nEach has a plain text page too, with its example and every prop: add .md to its address, such as ${SITE}/select.md.\n\n${list}\n\n## Sections\n\nWhole parts of a page for Tailwind projects, copied with shadcn.\n\n${blocks
    .map(({ name, title, description }) => `- [${title}](${SITE}/r/${name}.json): ${description}`)
    .join("\n")}\n\n## Apps\n\nWhole pages with their routes, for Next.js and Tailwind, copied with shadcn.\n\n${ready
    .map(({ name, title, description }) => `- [${title}](${SITE}/r/${name}.json): ${description}`)
    .join("\n")}\n`,
);

const readme = read(`${lib}README.md`);
const paragraphs = (...parts) => parts.filter(Boolean).join("\n\n");
const full = built.map(({ slug, item }) => {
  const types = source(`${slug}/types.ts`);
  const usage = readmeSection(readme, slug);
  const props = types && `\`\`\`ts\n${propsOf(types)}\n\`\`\``;
  return {
    slug,
    title: item.title,
    description: item.description,
    usage,
    props,
    settings: settingsOf(read(`${lib}dist/${slug}.css`) ?? "", slug),
  };
});

// One text page for each component, at its own address with .md after it. next.config.ts sends /select.md here.
const pages = `${docs}public/md/`;
rmSync(pages, { recursive: true, force: true });
mkdirSync(pages, { recursive: true });
for (const { slug, title, description, usage, props, settings } of full) {
  const page = paragraphs(
    `# ${title}`,
    description,
    `From Anwyn, a React component library: ${SITE}/${slug}`,
    `## Install\n\nIt needs React 19 or later.\n\n\`\`\`sh\nnpm i anwyn\n\`\`\``,
    `Or copy its source into the project:\n\n\`\`\`sh\nnpx shadcn@latest add ${SITE}/r/${slug}.json\n\`\`\``,
    usage && `## Usage\n\n${usage}`,
    props && `## Props\n\n${props}`,
    settings.length &&
      `## Styling\n\n\`className\` styles the outside. The parts inside take these CSS variables:\n\n${settings.map((name) => `- \`${name}\``).join("\n")}`,
    `How to set the brand colour, the corners and dark mode for every component: ${SITE}/llms.txt`,
  );
  writeFileSync(`${pages}${slug}.md`, `${page}\n`);
}
writeFileSync(
  `${docs}public/llms-full.txt`,
  `${intro}\n${full
    .map(({ slug, title, description, usage, props }) =>
      paragraphs(`## ${title}`, description, `${SITE}/${slug}`, usage, props && `Props:\n\n${props}`),
    )
    .join("\n\n")}\n`,
);

console.log(
  `registry: ${built.length} pieces, ${blocks.length} sections, ${full.length} text pages, llms.txt and llms-full.txt`,
);
