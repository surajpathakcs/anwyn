import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { install, skills } from "./skills";

const root = new URL("../../../", import.meta.url);
const folder = new URL("skills/", root);
const read = (path: string) => readFileSync(new URL(path, folder), "utf8");

test("the list has every skill there is, and the README too", () => {
  assert.deepEqual(readdirSync(folder).sort(), skills.map(({ slug }) => slug).sort());
  const readme = readFileSync(new URL("README.md", root), "utf8");
  for (const { slug } of skills) assert.ok(readme.includes(`\`${slug}\``) || readme.includes(install(slug)), slug);
});

test("agents can find and load each skill", () => {
  for (const { slug } of skills) {
    const text = read(`${slug}/SKILL.md`).replaceAll("\r\n", "\n");
    const [, name, description] = /^---\nname: (.+)\ndescription: (.+)\n---\n/.exec(text) ?? [];
    assert.equal(name, slug, "its name is its folder's");
    assert.ok(description.length <= 1024, `${slug}: the description is ${description.length} characters`);
    assert.ok(!/: |[<>]/.test(description), `${slug}: a colon and a space, or a tag, breaks the description`);
    assert.ok(text.split("\n").length < 500, `${slug} is too long to load at once`);
  }
});

test("each file a skill points to is there", () => {
  for (const { slug } of skills)
    for (const file of readdirSync(new URL(`${slug}/`, folder), { recursive: true, encoding: "utf8" }))
      if (file.endsWith(".md")) {
        const here = new URL(`${slug}/${file.replaceAll("\\", "/")}`, folder);
        for (const [, path] of readFileSync(here, "utf8").matchAll(/\]\((?!https?:|#)([^)#]+)/g))
          assert.ok(existsSync(new URL(path, here)), `${slug}/${file} → ${path}`);
      }
});
