// A class must be able to set a piece's variables, such as Tailwind's `[--anwyn-stat-ground:white]`. Utilities are in a
// layer, and what's in no layer wins over them whatever its specificity, so every default has to be in @layer base.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { it } from "node:test";
import postcss, { type AnyNode } from "postcss";

const src = join(import.meta.dirname, "..");
const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".css"));

const layered = (node: AnyNode): boolean => {
  for (let at = node.parent; at; at = at.parent as AnyNode["parent"])
    if (at.type === "atrule" && (at as postcss.AtRule).name === "layer") return true;
  return false;
};

it("every piece's default variables can be set from a class", () => {
  assert.ok(files.length > 100);
  const found: string[] = [];
  for (const file of files) {
    postcss.parse(readFileSync(join(src, file), "utf8")).walkRules((rule) => {
      if (layered(rule) || !/^:where\([^()]*(\([^()]*\)[^()]*)*\)$/.test(rule.selector.trim())) return;
      const own = rule.nodes.filter((node) => node.type === "decl");
      if (own.length > 0 && own.every((node) => node.prop.startsWith("--"))) found.push(`${file}: ${rule.selector}`);
    });
  }
  assert.deepEqual(found, []);
});
