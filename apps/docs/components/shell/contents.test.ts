import assert from "node:assert/strict";
import { test } from "node:test";
import { pieces } from "@/content/pieces";
import { sections } from "@/content/sections";
import { templates } from "@/content/templates";
import { composer, foldsOf, guides, parts, type Entry, type Fold } from "./contents";

const under = ({ entries, folds = [] }: Fold): Entry[] => [...entries, ...folds.flatMap(under)];

test("the menu has every component, section and template, each once", () => {
  const [components, blocks, pages] = parts.map(under);
  assert.equal(components?.length, pieces.length + 1);
  assert.equal(blocks?.length, sections.length + 1);
  assert.equal(pages?.length, templates.length + 1);
  const all = [...guides, ...parts.flatMap(under), composer].map(({ href }) => href);
  assert.equal(new Set(all).size, all.length);
});

test("a page opens the folds it's in, and only those", () => {
  assert.deepEqual(foldsOf("/button"), ["components", "components-buttons"]);
  assert.deepEqual(foldsOf("/sections/pricing"), ["sections", "sections-product"]);
  assert.deepEqual(foldsOf("/sections"), ["sections"]);
  assert.deepEqual(foldsOf("/starter"), ["templates"]);
  assert.deepEqual(foldsOf("/start"), []);
  assert.deepEqual(foldsOf("/composer"), []);
});
