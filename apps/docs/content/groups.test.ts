import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import facts from "./facts.json" with { type: "json" };
import { groups } from "./groups";
import { pieces } from "./pieces";

const docs = fileURLToPath(new URL("../", import.meta.url));
const slugs = pieces.map(({ slug }) => slug).sort();

test("every piece is in one group, once", () => {
  assert.deepEqual(groups.flatMap((group) => group.pieces).sort(), slugs);
});

test("a group's face is one of its own", () => {
  for (const { face, pieces: own, name } of groups) assert.ok(own.includes(face), name);
});

test("every piece has facts, and nothing else does", () => {
  assert.deepEqual(Object.keys(facts.pieces).sort(), slugs);
});

test("every piece has a picture in light and in dark", () => {
  for (const slug of slugs)
    for (const theme of ["light", "dark"])
      assert.ok(existsSync(`${docs}public/pieces/${slug}-${theme}.webp`), `${slug}-${theme}`);
});

test("every piece's page is headed by the name it has in the menu", () => {
  const folders = readdirSync(`${docs}app/(docs)`);
  for (const { slug, name } of pieces) {
    assert.ok(folders.includes(slug), slug);
    const page = readFileSync(`${docs}app/(docs)/${slug}/page.tsx`, "utf8");
    const heads = [`<DocHeader name="${name}">`, "<DocHeader name={piece.name}>"];
    assert.ok(
      heads.some((head) => page.includes(head)),
      `${slug} isn't headed "${name}"`,
    );
  }
});

test("the skill for AI agents says when to use every piece", () => {
  const skill = readFileSync(new URL("../../../skills/anwyn/SKILL.md", import.meta.url), "utf8");
  for (const slug of slugs) assert.ok(skill.includes(`(\`${slug}\``) || skill.includes(`\`${slug}\`)`), slug);
});

test("the README on GitHub lists every piece, by the name it has here", () => {
  const readme = readFileSync(new URL("../../../README.md", import.meta.url), "utf8");
  for (const { slug, name } of pieces)
    assert.ok(readme.includes(`[${name}](https://anwyn.surajpathak.com/${slug})`), slug);
});
