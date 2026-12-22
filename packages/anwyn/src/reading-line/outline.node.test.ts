import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addHeading, flatten, freeId, openSection, slug, type Section } from "./outline";

const outline = () => {
  const found: Section[] = [];
  addHeading(found, { at: 0, id: "a", text: "A" }, true);
  addHeading(found, { at: 1, id: "b", text: "B" }, true);
  addHeading(found, { at: 2, id: "c", text: "C" }, false);
  return found;
};

describe("outline", () => {
  it("makes ids as Markdown renderers do", () => {
    assert.equal(slug("  Café & crème_brûlée! "), "cafe-creme-brulee");
    assert.equal(
      freeId("Setup", (id) => ["setup", "setup-2"].includes(id)),
      "setup-3",
    );
    assert.equal(
      freeId("!!", () => false),
      "section",
    );
  });
  it("nests subsections, but shows one before any section as a section", () => {
    const found = outline();
    assert.deepEqual(
      found.map((s) => s.id),
      ["a", "c"],
    );
    assert.deepEqual(
      found[0].subs.map((s) => s.id),
      ["b"],
    );
    assert.deepEqual(
      flatten(found).map((h) => h.at),
      [0, 1, 2],
    );
  });
  it("opens the section holding the heading being read", () => {
    assert.equal(openSection(outline(), -1), -1);
    assert.equal(openSection(outline(), 1), 0);
    assert.equal(openSection(outline(), 2), 1);
  });
});
