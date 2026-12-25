import assert from "node:assert/strict";
import { test } from "node:test";
import { follow, makeConnector, makeItem, makeSection, packageOf, propsOf, readmeSection } from "./registry.mjs";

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

test("keeps the folder shape and adds the styles", () => {
  const item = makeItem({ name: "a", files: new Map([["a/a.tsx", "code"]]), dependencies: [], styles: [["a", "css"]] });
  assert.deepEqual(
    item.files.map((file) => file.target),
    ["components/anwyn/a/a.tsx", "components/anwyn/a/a.css"],
  );
  assert.match(item.docs, /a\/a\.css/);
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
    'import { A } from "@/components/anwyn/a-b";\nimport "@/components/anwyn/a-b/a-b.css";\nconst photo = "https://anwyn.surajpathak.com/samples/p1.jpg";\n',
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
