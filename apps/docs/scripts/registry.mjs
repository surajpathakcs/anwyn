// The pure parts of build-registry.mjs: finding what a piece is made of, and making its registry item.
// Paths are relative to the library's src/, with forward slashes.
import { posix } from "node:path";
import postcss from "postcss";
import { format } from "prettier";
import ts from "typescript";

export const SITE = "https://anwyn.surajpathak.com";

/** What a file imports or re-exports, type-only ones included. */
export function importsOf(code) {
  return ts.preProcessFile(code, true, true).importedFiles.map((file) => file.fileName);
}

/** The package a bare specifier belongs to, or null for React and Node's own. */
export function packageOf(specifier) {
  if (specifier.startsWith("node:")) return null;
  const parts = specifier.split("/");
  const name = specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
  return name === "react" || name === "react-dom" ? null : name;
}

/** Follows relative imports from `entry`. `read(path)` returns a file's text, or null if there is none. */
export function follow(entry, read) {
  const files = new Map();
  const packages = new Set();
  const visit = (path) => {
    if (files.has(path)) return;
    const content = read(path);
    files.set(path, content);
    for (const specifier of importsOf(content)) {
      if (!specifier.startsWith(".")) {
        const name = packageOf(specifier);
        if (name) packages.add(name);
        continue;
      }
      if (specifier.endsWith(".css")) continue; // styles come compiled, never from source
      const base = posix.join(posix.dirname(path), specifier);
      const found = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find(
        (candidate) => /\.tsx?$/.test(candidate) && read(candidate) !== null,
      );
      if (!found) throw new Error(`${path}: can't find "${specifier}"`);
      if (!/\.test\.tsx?$/.test(found)) visit(found);
    }
  };
  visit(entry);
  return { files, dependencies: [...packages].sort() };
}

/** Notes to our own linter. Other projects don't have these rules, and theirs warns about a note it has no use for. */
const OUR_RULES = /^ *\/\/ eslint-disable-next-line @typescript-eslint\/(?:no-deprecated|no-invalid-void-type)\b.*\n/gm;
export const withoutOurNotes = (code) => code.replace(OUR_RULES, "");

/** A copied piece brings its own styles, so what imported them from npm goes. */
const OWN_STYLES = /^import "anwyn\/[\w-]+\.css";\n/gm;

const file = (path, content) => ({
  path: `components/anwyn/${path}`,
  content,
  type: "registry:component",
  target: `components/anwyn/${path}`,
});

const tidied = new Map();
/** A stylesheet as a person would write it: it comes compiled into one line, and a copied piece is there to be changed. */
export async function readable(css) {
  const done = tidied.get(css);
  if (done) return done;
  const lines = await format(css, { parser: "css", printWidth: 120 });
  const spaced = lines.replace(/^( *)\}\n(?=\1[^\s}])/gm, "$1}\n\n");
  tidied.set(css, spaced);
  return spaced;
}

/** A registry item. `styles` are [piece, compiled css] pairs. */
export async function makeItem({ name, title, description, files, dependencies, styles }) {
  // The piece brings its styles, so there is nothing to forget.
  const imports = styles.map(([piece]) => `import "${piece === name ? "." : `../${piece}`}/${piece}.css";\n`).join("");
  const withStyles = (path, code) =>
    path === `${name}/index.ts` ? code.replace(/^("use client";\n+)?/, (first) => first + imports) : code;
  const sheets = await Promise.all(
    styles.map(async ([piece, css]) => file(`${piece}/${piece}.css`, await readable(ownSwitch(css)))),
  );
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name,
    type: "registry:component",
    title,
    description,
    dependencies,
    files: [
      ...[...files].map(([path, content]) => file(path, withStyles(path, ownSwitchCode(withoutOurNotes(content))))),
      ...sheets,
    ],
  };
}

/**
 * The registry item of a section: its file and any beside it that it imports, in the project's components/sections,
 * and the pieces it uses, which come from their own items. Its photographs stay on the docs site until they're changed.
 */
export function makeSection({ slug, title, description, source }) {
  const pieces = new Set();
  const file = (name) => {
    const content = source(name)
      .replace(OWN_STYLES, "")
      .replace(/"anwyn\/([\w-]+)"/g, (_, piece) => {
        pieces.add(piece);
        return `"@/components/anwyn/${piece}"`;
      })
      .replaceAll('"/samples/', `"${SITE}/samples/`);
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
    registryDependencies: [...pieces].sort().map((piece) => `${SITE}/r/${piece}.json`),
    files: [main, ...beside],
  };
}

/**
 * A piece's stylesheet for a shadcn project. Those go dark by a class, and without it they're light whatever the
 * visitor's system says, so what follows the system is left out: it would put pale words on a light page.
 */
export function ownSwitch(css) {
  const root = postcss.parse(css);
  root.walkAtRules("media", (media) => {
    if (!/^\(prefers-color-scheme:\s*dark\)$/.test(media.params)) return;
    media.walkRules((rule) => {
      if (/\[data-anwyn-theme="?auto"?\]:not\(:is\(\.light/.test(rule.selector)) rule.remove();
    });
    media.walkAtRules((inner) => {
      if (inner.nodes?.length === 0) inner.remove();
    });
    if (!media.nodes.length) media.remove();
  });
  return root.toString();
}
/** The same, for what is drawn by a script. */
export const ownSwitchCode = (code) => code.replace('"(prefers-color-scheme: dark)"', '"not all"');

/** Where people go once they've signed in. */
const INSIDE = /(export const inside = )[^;]+;/;

/**
 * The registry item of a whole app: `pages`, by their paths in the app's folder, become routes under app/<slug>, and
 * `files` go beside them in components/<slug>.
 */
export function makeApp({ slug, title, description, pages, files, page, file }) {
  const pieces = new Set();
  const turn = (code) =>
    code
      .replace(OWN_STYLES, "")
      .replace(/"anwyn\/([\w-]+)"/g, (_, piece) => {
        pieces.add(piece);
        return `"@/components/anwyn/${piece}"`;
      })
      .replaceAll('"/samples/', `"${SITE}/samples/`)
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
    registryDependencies: [...pieces].sort().map((piece) => `${SITE}/r/${piece}.json`),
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
  const needs = new Set(flow.registryDependencies);
  const need = (name) => needs.add(`${SITE}/r/${name}.json`);
  const turn = (code) =>
    code
      .replace(OWN_STYLES, "")
      .replace(/"anwyn\/([\w-]+)"/g, (_, piece) => {
        need(piece);
        return `"@/components/anwyn/${piece}"`;
      })
      .replace(/"@\/sections\/([\w-]+)"/g, (_, section) => {
        need(`section-${section}`);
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
    docs,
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

/** The registry item of a one-page template: its folder, as app/<slug>. Its photographs stay on the docs site. */
export function makeTemplate({ slug, title, description, files, file }) {
  const pieces = new Set();
  const turn = (code) =>
    code
      .replace(OWN_STYLES, "")
      .replace(/"anwyn\/([\w-]+)"/g, (_, piece) => {
        pieces.add(piece);
        return `"@/components/anwyn/${piece}"`;
      })
      .replaceAll('"/samples/', `"${SITE}/samples/`);
  const parts = files.map((name) => {
    const path = `app/${slug}/${name}`;
    return { path, content: turn(file(name)), type: "registry:file", target: path };
  });
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: `template-${slug}`,
    type: "registry:block",
    title,
    description,
    docs: `Your page is at /${slug}, and every word is in app/${slug}/content.ts. To see our photographs until you add yours, allow ${new URL(SITE).hostname} in images.remotePatterns in next.config.`,
    registryDependencies: [...pieces].sort().map((piece) => `${SITE}/r/${piece}.json`),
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
