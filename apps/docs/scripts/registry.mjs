// The pure parts of build-registry.mjs: making the registry items of sections and templates. Components come from npm.
import { readFileSync } from "node:fs";
import { extras } from "../../../packages/anwyn/scripts/pieces.mjs";

export const SITE = "https://anwyn.surajpathak.com";

const { version } = JSON.parse(readFileSync(new URL("../../../packages/anwyn/package.json", import.meta.url), "utf8"));

/** An import of one stylesheet from npm. The everyday ones are all in styles.css, which the project has once. */
const STYLES = /^import "anwyn\/([\w-]+)\.css";\n/gm;

/** Our code as it's copied into a project: without the stylesheets it has already, and with our photographs. */
const copied = (code) =>
  code.replace(STYLES, (line, piece) => (extras.has(piece) ? line : "")).replaceAll('"/samples/', `"${SITE}/samples/`);

/** Said once it's installed. Components follow the visitor's system if the page doesn't say, and a shadcn page is light. */
const LIGHT =
  'Anwyn goes dark with the "dark" class, like the rest of your project. If your site is always light, or has no switch yet, put class="light" on <html>.';

/**
 * What an item needs if any of its files uses a component: the package, and its styles, once, in the global sheet.
 * `docs` is what the command says at the end.
 */
const needsOf = (files, docs) =>
  files.some(({ content }) => /"anwyn\//.test(content))
    ? {
        dependencies: [`anwyn@^${version}`],
        css: { '@import "anwyn/styles.css"': {} },
        docs: [docs, LIGHT].filter(Boolean).join(" "),
      }
    : docs
      ? { docs }
      : {};

/**
 * The registry item of a section: its file and any beside it that it imports, in the project's components/sections.
 * The components it uses come from npm. Its photographs stay on the docs site until they're changed.
 */
export function makeSection({ slug, title, description, source }) {
  const file = (name) => {
    const content = copied(source(name));
    const path = `components/sections/${name}`;
    return { path, content, type: "registry:component", target: path };
  };
  const main = file(`${slug}.tsx`);
  const beside = [...main.content.matchAll(/from "\.\/([\w-]+)"/g)].map(([, name]) => file(`${name}.ts`));
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: `section-${slug}`,
    type: "registry:block",
    title,
    description,
    ...needsOf([main, ...beside]),
    files: [main, ...beside],
  };
}

/** Where people go once they've signed in. */
const INSIDE = /(export const inside = )[^;]+;/;

/**
 * The registry item of a whole app: `pages`, by their paths in the app's folder, become routes under app/<slug>, and
 * `files` go beside them in components/<slug>.
 */
export function makeApp({ slug, title, description, pages, files, page, file }) {
  const turn = (code) =>
    copied(code)
      .replaceAll(`"@/${slug}/`, `"@/components/${slug}/`)
      .replace(/(export const base = )"[^"]*"/, `$1"/${slug}"`)
      // By itself, the account flow leads to its own settings. The starter has an app to lead to.
      .replace(INSIDE, "$1`${base}/settings`;");
  const routes = pages.map((path) => ({
    path: `app/${slug}/${path}`,
    content: turn(page(path)),
    type: "registry:page",
    target: `app/${slug}/${path}`,
  }));
  const parts = files.map((name) => ({
    path: `components/${slug}/${name}`,
    content: turn(file(name)),
    type: "registry:component",
    target: `components/${slug}/${name}`,
  }));
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: `app-${slug}`,
    type: "registry:block",
    title,
    description,
    ...needsOf([...routes, ...parts]),
    files: [...routes, ...parts],
  };
}

/**
 * The registry item of the starter: a site, sign-up and the app behind it, joined up. Its `pages` go to the top of
 * app/, so the site is the front page, and /templates/starter goes from every address. `account` is the account flow, as
 * `makeApp` takes it. It comes whole, except that its settings are in the starter's app and lead there.
 */
export function makeStarter({ title, description, docs, pages, files, page, file, account }) {
  const flow = makeApp({ ...account, slug: "account", title, description });
  const needs = new Set();
  const turn = (code) =>
    copied(code)
      .replace(/"@\/sections\/([\w-]+)"/g, (_, section) => {
        needs.add(`${SITE}/r/section-${section}.json`);
        return `"@/components/sections/${section}"`;
      })
      .replace(/"@\/(starter|account)\//g, '"@/components/$1/')
      .replace(/"\/templates\/starter([^"]*)"/g, (_, rest) => `"${rest || "/"}"`);
  const routes = pages.map((path) => ({
    path: `app/${path}`,
    content: turn(page(path)),
    type: "registry:page",
    target: `app/${path}`,
  }));
  const parts = files.map((name) => ({
    path: `components/starter/${name}`,
    content: turn(file(name)),
    type: "registry:component",
    target: `components/starter/${name}`,
  }));
  const kept = flow.files
    .filter(({ target }) => !target.startsWith("app/account/settings/"))
    .map((one) =>
      one.target === "components/account/base.ts" ? { ...one, content: one.content.replace(INSIDE, '$1"/app";') } : one,
    );
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: "app-starter",
    type: "registry:block",
    title,
    description,
    ...needsOf([...routes, ...parts, ...kept], docs),
    registryDependencies: [...needs].sort(),
    files: [...routes, ...parts, ...kept],
  };
}

/**
 * The registry item of a connector: a server function for a section, and the files beside it that it imports. It brings
 * the section, whose types it uses. One that opens with a path in a comment, `// app/api/x/route.ts`, goes there. `env` are left as empty lines in the project's .env.local, to fill in.
 */
export function makeConnector({ slug, title, section, env, dependencies = [], source }) {
  const file = (name) => {
    const path = `connectors/${name}.ts`;
    const content = source(`${name}.ts`).replaceAll('"@/sections/', '"@/components/sections/');
    const route = /^\/\/ (app\/\S+)\n/.exec(content)?.[1];
    return { path, content, type: route ? "registry:file" : "registry:lib", target: route ?? path };
  };
  const main = file(slug);
  const beside = [...main.content.matchAll(/from "\.\/([\w-]+)"/g)].map(([, name]) => file(name));
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: `connect-${slug}`,
    type: "registry:block",
    title,
    description: "",
    dependencies,
    registryDependencies: [`${SITE}/r/section-${section}.json`],
    files: [main, ...beside],
    envVars: Object.fromEntries(env.map((name) => [name, ""])),
  };
}

/** The registry item of a one-page template: its folder, as app/<route>. Its photographs stay on the docs site. */
export function makeTemplate({ route, title, description, files, file }) {
  const parts = files.map((name) => {
    const path = `app/${route}/${name}`;
    return { path, content: copied(file(name)), type: "registry:file", target: path };
  });
  const photographs = parts.some(({ content }) => content.includes(`${SITE}/samples/`))
    ? ` To see our photographs until you add yours, allow ${new URL(SITE).hostname} in images.remotePatterns in next.config.`
    : "";
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: `template-${route}`,
    type: "registry:block",
    title,
    description,
    ...needsOf(parts, `Your page is at /${route}, and every word is in app/${route}/content.ts.${photographs}`),
    files: parts,
  };
}

/**
 * The registry item of an app's own backend: `connectors/<app>`. A file that opens with a path in a comment, such as
 * `// app/api/x/route.ts`, goes there. The rest stay together, and `api.ts` is what the app is pointed at.
 */
export function makeBackend({ app, title, description, dependencies, env, files, file }) {
  const folder = `connectors/${app}`;
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: `connect-${app}`,
    type: "registry:block",
    title,
    description,
    dependencies,
    registryDependencies: [`${SITE}/r/app-${app}.json`],
    files: files.map((name) => {
      const content = file(name)
        .replaceAll(`"@/${app}/`, `"@/components/${app}/`)
        .replaceAll(`\`${app}/`, `\`components/${app}/`);
      const target = /^\/\/ (app\/\S+)\n/.exec(content)?.[1] ?? `${folder}/${name}`;
      return { path: `${folder}/${name}`, content, type: "registry:file", target };
    }),
    envVars: Object.fromEntries(env.map((name) => [name, ""])),
  };
}

/**
 * The same backend for the starter. It brings no pages, since the starter has them, and adds what an app needs on the
 * server: who is asking, and a proxy that sends strangers to sign in. `who` gives the pretend invoices to whoever is
 * signed in for real, until those are connected too.
 */
export function makeStarterBackend(backend, { session, proxy, who }) {
  const add = (target, content) => ({ path: target, content, type: "registry:file", target });
  return {
    ...backend,
    name: "connect-starter",
    title: "The starter, on Better Auth and Stripe",
    description:
      "The real backend for sign-up, passwords, team and billing in the starter, and the check of who is asking.",
    registryDependencies: [],
    files: [
      ...backend.files.map((one) => ({
        ...one,
        content: one.content
          .replaceAll("connect-account", "connect-starter")
          .replace("brings the pages, these files", "brings these files")
          .replace("the pages' `layout.tsx`", "`app/account/layout.tsx` and `app/app/layout.tsx`"),
      })),
      add("connectors/account/session.ts", session),
      add("proxy.ts", proxy),
      add("components/starter/who.ts", who),
    ],
  };
}

/** The README section whose example imports the piece, without its heading and docs link. */
export function readmeSection(readme, slug) {
  const section = readme
    .replace(/\r\n/g, "\n")
    .split(/^(?=##\s|###\s)/m)
    .find((part) => part.startsWith("### ") && part.includes(`"anwyn/${slug}"`));
  if (!section) return "";
  return section
    .replace(/^###.*\n/, "")
    .replace(/^\[.*→\]\(.*\)\n?/m, "")
    .trim();
}

/** The settings a stylesheet offers under its own name, such as --anwyn-select-radius, each once. */
export function settingsOf(css, slug) {
  const names = css.match(new RegExp(`(?<=var\\()--anwyn-${slug}-[a-z0-9-]+`, "g")) ?? [];
  return [...new Set(names)].sort();
}

/** types.ts without its imports, doc comments and all. */
export function propsOf(types) {
  return types
    .replace(/\r\n/g, "\n")
    .replace(/^import\s[^;]*;\n/gm, "")
    .trim();
}
