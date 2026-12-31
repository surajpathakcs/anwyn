import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  follow,
  makeApp,
  makeBackend,
  makeStarter,
  makeStarterBackend,
  makeTemplate,
  makeConnector,
  makeItem,
  makeSection,
  ownSwitch,
  ownSwitchCode,
  packageOf,
  propsOf,
  readable,
  readmeSection,
  settingsOf,
  withoutOurNotes,
} from "./registry.mjs";

const src = {
  "a/index.ts": '"use client";\nexport { A } from "./a";\nexport type { P } from "./types";',
  "a/a.tsx": [
    'import { useId } from "react";',
    'import { x } from "@scope/pkg/sub";',
    'import { cx } from "../internal/cx";',
    'import { B } from "../b";',
    '// import "./gone";',
    'import type { P } from "./types";',
  ].join("\n"),
  "a/types.ts": "export interface P {}",
  "internal/cx.ts": "export const cx = 1;",
  "b/index.ts": 'export * from "./b.node.test";',
  "b/b.node.test.ts": 'import "vitest";',
};
const read = (path) => src[path] ?? null;

test("follows imports into other folders, skipping tests and comments", () => {
  const { files, dependencies } = follow("a/index.ts", read);
  assert.deepEqual([...files.keys()].sort(), ["a/a.tsx", "a/index.ts", "a/types.ts", "b/index.ts", "internal/cx.ts"]);
  assert.deepEqual(dependencies, ["@scope/pkg"]);
});

test("says which import is missing", () => {
  assert.throws(() => follow("c.ts", (path) => (path === "c.ts" ? 'import "./no";' : null)), /c\.ts.*\.\/no/);
});

test("leaves React out of the packages", () => {
  assert.equal(packageOf("react-dom/client"), null);
  assert.equal(packageOf("clsx"), "clsx");
});

test("keeps the folder shape and adds the styles", async () => {
  const item = await makeItem({
    name: "a",
    files: new Map([
      ["a/index.ts", '"use client";\nexport * from "./a";'],
      ["a/a.tsx", "code"],
    ]),
    dependencies: [],
    styles: [
      ["a", ".a{}"],
      ["b", ".b{}"],
    ],
  });
  assert.deepEqual(
    item.files.map((file) => file.target),
    ["a/index.ts", "a/a.tsx", "a/a.css", "b/b.css"].map((path) => `components/anwyn/${path}`),
  );
  assert.equal(item.files[0].content, '"use client";\nimport "./a.css";\nimport "../b/b.css";\nexport * from "./a";');
});

test("writes a copied stylesheet out in lines, and changes nothing in it", async () => {
  const css =
    '@layer base{.a{color:red;margin:0}.a[b="}"]{--x: ;inset:0}}@media (width<30em){.a::before{content:"a  b"}}';
  const written = await readable(css);
  assert.equal(
    written,
    `@layer base {
  .a {
    color: red;
    margin: 0;
  }

  .a[b="}"] {
    --x: ;
    inset: 0;
  }
}

@media (width<30em) {
  .a::before {
    content: "a  b";
  }
}
`,
  );
});

test("finds a README example and keeps doc comments", () => {
  const readme = '## C\n\n### A\n\nText.\n\n`from "anwyn/a"`\n\n[Props →](x)\n\n## Styles\n';
  assert.equal(readmeSection(readme, "a"), 'Text.\n\n`from "anwyn/a"`');
  assert.equal(
    propsOf('import type { X } from "y";\n\n/** One. */\nexport type A = X;\n'),
    "/** One. */\nexport type A = X;",
  );
});

test("points a section at the copied pieces and the site's photographs", () => {
  const code = 'import { A } from "anwyn/a-b";\nimport "anwyn/a-b.css";\nconst photo = "/samples/p1.jpg";\n';
  const item = makeSection({ slug: "hero", title: "Hero", description: "", source: () => code });
  assert.deepEqual(item.registryDependencies, ["https://anwyn.surajpathak.com/r/a-b.json"]);
  assert.equal(
    item.files[0].content,
    'import { A } from "@/components/anwyn/a-b";\nconst photo = "https://anwyn.surajpathak.com/samples/p1.jpg";\n',
  );
});

test("a section brings the files beside it", () => {
  const files = { "pay.tsx": 'import { ask } from "./pay-rules";', "pay-rules.ts": "export const ask = 1;" };
  const item = makeSection({ slug: "pay", title: "Pay", description: "", source: (name) => files[name] });
  assert.deepEqual(
    item.files.map(({ path }) => path),
    ["components/sections/pay.tsx", "components/sections/pay-rules.ts"],
  );
});

test("a connector that opens with a path in app/ is put there, with the packages it needs", () => {
  const code = '// app/api/x/route.ts\nimport X from "x";\n';
  const item = makeConnector({
    slug: "x",
    title: "",
    section: "x",
    env: ["KEY"],
    dependencies: ["x"],
    source: () => code,
  });
  assert.equal(item.files[0].target, "app/api/x/route.ts");
  assert.deepEqual(item.dependencies, ["x"]);
});

test("a connector brings its section and its helper, and leaves its settings to be filled in", () => {
  const files = {
    "send.ts": '"use server";\nimport type { A } from "@/sections/answer";\nimport { mail } from "./mail";',
    "mail.ts": "export const mail = 1;",
  };
  const item = makeConnector({ slug: "send", title: "", section: "pay", env: ["KEY"], source: (name) => files[name] });
  assert.deepEqual(item.registryDependencies, ["https://anwyn.surajpathak.com/r/section-pay.json"]);
  assert.deepEqual(item.envVars, { KEY: "" });
  assert.deepEqual(
    item.files.map(({ target }) => target),
    ["connectors/send.ts", "connectors/mail.ts"],
  );
  assert.match(item.files[0].content, /"@\/components\/sections\/answer"/);
});

test("an app brings its routes and its parts, and links to where it will be", () => {
  const code = {
    "page.tsx": 'import { Home } from "@/desk/home";',
    "home.tsx": 'import { Button } from "anwyn/button";\nimport "anwyn/button.css";\nimport { base } from "./base";',
    "base.ts": 'export const base = "/templates/x";',
  };
  const item = makeApp({
    slug: "desk",
    title: "",
    description: "",
    pages: ["page.tsx"],
    files: ["base.ts", "home.tsx"],
    page: (path) => code[path],
    file: (path) => code[path],
  });
  assert.deepEqual(
    item.files.map(({ target }) => target),
    ["app/desk/page.tsx", "components/desk/base.ts", "components/desk/home.tsx"],
  );
  assert.match(item.files[0].content, /"@\/components\/desk\/home"/);
  assert.equal(item.files[1].content, 'export const base = "/desk";');
  assert.match(item.files[2].content, /"@\/components\/anwyn\/button"/);
  assert.doesNotMatch(item.files[2].content, /\.css/);
  assert.deepEqual(item.registryDependencies, ["https://anwyn.surajpathak.com/r/button.json"]);
});

const starterCode = {
  "page.tsx": 'import { Site } from "@/starter/site";',
  "app/page.tsx": 'import { Footer } from "@/sections/footer";',
  "base.ts": 'export const home = "/templates/starter";\nexport const app = "/templates/starter/app";',
  "site.tsx":
    'import { base } from "@/account/base";\nimport { Button } from "anwyn/button";\nimport "anwyn/button.css";',
};
const accountCode = {
  "page.tsx": 'import { Start } from "@/account/start";',
  "settings/page.tsx": "export default 1;",
  "base.ts": 'export const base = "/templates/account";\nexport const inside = "/templates/starter/app";',
};
const account = {
  slug: "account",
  pages: ["page.tsx", "settings/page.tsx"],
  files: ["base.ts"],
  page: (path) => accountCode[path],
  file: (path) => accountCode[path],
};

test("the starter puts the site at the front, and brings sign-up that leads into its app", () => {
  const item = makeStarter({
    title: "",
    description: "",
    docs: "",
    pages: ["page.tsx", "app/page.tsx"],
    files: ["base.ts", "site.tsx"],
    page: (path) => starterCode[path],
    file: (path) => starterCode[path],
    account,
  });
  const files = Object.fromEntries(item.files.map(({ target, content }) => [target, content]));
  assert.deepEqual(Object.keys(files), [
    "app/page.tsx",
    "app/app/page.tsx",
    "components/starter/base.ts",
    "components/starter/site.tsx",
    "app/account/page.tsx",
    "components/account/base.ts",
  ]);
  assert.match(files["app/page.tsx"], /"@\/components\/starter\/site"/);
  assert.equal(files["components/starter/base.ts"], 'export const home = "/";\nexport const app = "/app";');
  assert.match(files["components/starter/site.tsx"], /"@\/components\/account\/base"/);
  assert.equal(files["components/account/base.ts"], 'export const base = "/account";\nexport const inside = "/app";');
  assert.deepEqual(item.registryDependencies, [
    "https://anwyn.surajpathak.com/r/button.json",
    "https://anwyn.surajpathak.com/r/section-footer.json",
  ]);
});

test("the account flow by itself still leads to its own settings", () => {
  const item = makeApp({ ...account, title: "", description: "" });
  const base = item.files.find(({ target }) => target === "components/account/base.ts");
  assert.match(base.content, /inside = `\$\{base\}\/settings`;/);
});

test("the starter's backend leaves its pages alone, and adds the check of who is asking", () => {
  const backend = {
    name: "connect-account",
    registryDependencies: ["app-account"],
    files: [{ target: "connectors/account/README.md", content: "add connect-account" }],
  };
  const item = makeStarterBackend(backend, { session: "session", proxy: "door", who: "who" });
  assert.deepEqual(item.registryDependencies, []);
  assert.deepEqual(
    item.files.map(({ target, content }) => [target, content]),
    [
      ["connectors/account/README.md", "add connect-starter"],
      ["connectors/account/session.ts", "session"],
      ["proxy.ts", "door"],
      ["components/starter/who.ts", "who"],
    ],
  );
});

test("the built starter asks for nothing that isn't there, and has no address of ours left in it", () => {
  const folder = new URL("../public/r/", import.meta.url);
  const item = JSON.parse(readFileSync(new URL("app-starter.json", folder), "utf8"));
  const there = new Set(item.files.map(({ target }) => target.replace(/\.tsx?$/, "")));
  const built = new Set(readdirSync(folder));
  for (const address of item.registryDependencies) assert.ok(built.has(address.split("/").at(-1)), address);
  for (const { target, content } of item.files) {
    assert.doesNotMatch(content, /\/templates\/|"anwyn\/|"@\/(?!components\/)/, target);
    for (const [, path] of content.matchAll(/"@\/(components\/(?:starter|account)\/[\w-]+)"/g)) {
      assert.ok(there.has(path), `${target} needs ${path}`);
    }
  }
});

test("a copied piece goes dark by the project's own class, and not by the visitor's system", () => {
  const css =
    ":where(.a){--a:1}:where(.a):where([data-anwyn-theme=dark],:is(.dark,[data-theme=dark]) [data-anwyn-theme=auto]){--a:2}" +
    "@media (prefers-color-scheme:dark){:where(.a):where([data-anwyn-theme=auto]:not(:is(.light,[data-theme=light]) *)){--a:2}@supports (color:red){:where(.a):where([data-anwyn-theme=auto]:not(:is(.light,[data-theme=light]) *)){--a:3}}}" +
    "@media (prefers-reduced-motion:reduce){.a{transition:none}}";
  const own = ownSwitch(css);
  assert.ok(!own.includes("prefers-color-scheme"));
  assert.ok(own.includes(":is(.dark,") && own.includes("prefers-reduced-motion"));
  assert.equal(ownSwitchCode('const D = "(prefers-color-scheme: dark)";'), 'const D = "not all";');
});

test("no built piece follows the visitor's system", () => {
  const folder = new URL("../public/r/", import.meta.url);
  const wrong = readdirSync(folder).filter(
    (name) =>
      /^(?!registry)/.test(name) && /prefers-color-scheme:\s*dark/.test(readFileSync(new URL(name, folder), "utf8")),
  );
  assert.deepEqual(wrong, []);
});

test("an app's backend puts its routes where Next.js looks, and points at the copied app", () => {
  const code = {
    "auth.ts": 'import { base } from "@/desk/base";',
    "route-auth.ts": "// app/api/auth/[...all]/route.ts\nexport const GET = 1;",
  };
  const item = makeBackend({
    app: "desk",
    title: "",
    description: "",
    dependencies: ["better-auth"],
    env: ["KEY"],
    files: Object.keys(code),
    file: (name) => code[name],
  });
  assert.deepEqual(
    item.files.map(({ target }) => target),
    ["connectors/desk/auth.ts", "app/api/auth/[...all]/route.ts"],
  );
  assert.match(item.files[0].content, /"@\/components\/desk\/base"/);
  assert.deepEqual(item.registryDependencies, ["https://anwyn.surajpathak.com/r/app-desk.json"]);
});

test("a one-page template becomes a route, with its pieces and our photographs", () => {
  const code = {
    "content.ts": 'export const src = "/samples/a.jpg";',
    "page.tsx": 'import { Copy } from "anwyn/copy";\nimport "anwyn/copy.css";\nimport { src } from "./content";',
  };
  const item = makeTemplate({
    slug: "hello",
    title: "",
    description: "",
    files: Object.keys(code),
    file: (name) => code[name],
  });
  assert.deepEqual(
    item.files.map(({ target }) => target),
    ["app/hello/content.ts", "app/hello/page.tsx"],
  );
  assert.match(item.files[0].content, /"https:\/\/anwyn\.surajpathak\.com\/samples\/a\.jpg"/);
  assert.match(item.files[1].content, /"@\/components\/anwyn\/copy"/);
  assert.doesNotMatch(item.files[1].content, /copy\.css/);
  assert.deepEqual(item.registryDependencies, ["https://anwyn.surajpathak.com/r/copy.json"]);
});

test("a copied piece leaves our own linter's notes behind, and keeps the ones others need", () => {
  const code = [
    "  // eslint-disable-next-line @typescript-eslint/no-deprecated -- for old browsers",
    "  clip: 0,",
    "  // eslint-disable-next-line react-hooks/exhaustive-deps -- once",
    "}, []);",
  ].join("\n");
  assert.equal(
    withoutOurNotes(code),
    "  clip: 0,\n  // eslint-disable-next-line react-hooks/exhaustive-deps -- once\n}, []);",
  );
});

test("lists a stylesheet's own settings once, and nobody else's", () => {
  const css = ".a{color:var(--anwyn-tab-ink,var(--anwyn-color));gap:var(--anwyn-tab-gap);fill:var(--anwyn-tab-ink)}";
  assert.deepEqual(settingsOf(css + ".b{--anwyn-tab-set:1;gap:var(--anwyn-table-gap)}", "tab"), [
    "--anwyn-tab-gap",
    "--anwyn-tab-ink",
  ]);
});
