import assert from "node:assert/strict";
import { test } from "node:test";
import { looks, sites } from "@/content/sites";
import { addressOf, changedPart, filesOf, menuOf, readSite, withPart } from "./arrange";

test("a new part goes above the footer, and a header above everything", () => {
  assert.deepEqual(withPart(["quotes", "footer"], "pricing"), ["quotes", "pricing", "footer"]);
  assert.deepEqual(withPart(["quotes"], "footer"), ["quotes", "footer"]);
  assert.deepEqual(withPart(["quotes", "footer"], "header"), ["header", "quotes", "footer"]);
});

test("only parts that aren't there yet are offered, under the names of their families", () => {
  const added: string[] = [];
  const menu = menuOf(["quotes", "hero-name", "project-list", "project-grid", "experience", "contact"], (part) =>
    added.push(part),
  );
  assert.deepEqual(
    menu.flatMap((item) => (item.type === "heading" ? item.label : [])),
    ["A place to stay", "A product"],
  );
  const offered = menu.flatMap((item) => (item.type === undefined ? item : []));
  assert.ok(!offered.some(({ id }) => id === "quotes"));
  offered.find(({ id }) => id === "pricing")?.onSelect?.();
  assert.deepEqual(added, ["pricing"]);
});

const read = (query: string) => {
  const { parts, look } = readSite(new URLSearchParams(query));
  return [parts.join(), look.slug];
};
const start = sites[0].parts.join();

test("an address holds the parts and the look, and leaves out what is as it was at first", () => {
  const [paper, moss] = looks;
  assert.equal(addressOf({ parts: sites[0].parts, look: paper }), "");
  assert.equal(addressOf({ parts: ["header", "pricing"], look: moss }), "?parts=header.pricing&look=moss");
  for (const parts of [["pricing", "stay-hero"], [], sites[0].parts] as const)
    for (const look of looks)
      assert.deepEqual(readSite(new URLSearchParams(addressOf({ parts, look }))), { parts, look });
});

test("what an address gets wrong is ignored", () => {
  assert.deepEqual(read(""), [start, "paper"]);
  assert.deepEqual(read("parts=pricing.nonsense.pricing.quotes&look=neon"), ["pricing,quotes", "paper"]);
  assert.deepEqual(read("parts=nonsense&look=clay&look=sea"), [start, "clay"]);
  // Working parts don't follow one another down a page, so they aren't parts here.
  assert.deepEqual(read("parts=help"), [start, "paper"]);
});

test("each file is coloured as what it is", () => {
  const files = filesOf({ parts: ["contact"], look: looks[0] });
  assert.deepEqual(
    files.map(({ name, lang }) => [name, lang]),
    [
      ["Terminal", "bash"],
      ["page.tsx", undefined],
      ["globals.css", undefined],
      [".env.local", "bash"],
    ],
  );
});

test("the part to look at is the one that changed", () => {
  assert.equal(changedPart(["quotes", "pricing"], ["quotes", "contact", "pricing"]), "contact");
  assert.equal(changedPart(["quotes", "pricing", "contact"], ["contact", "quotes", "pricing"]), "contact");
  assert.equal(changedPart(["quotes", "pricing", "contact"], ["pricing", "contact", "quotes"]), "quotes");
  assert.equal(changedPart(["quotes", "pricing", "contact"], ["quotes", "contact"]), "contact");
  assert.equal(changedPart(["quotes", "pricing"], ["quotes"]), "quotes");
  assert.equal(changedPart(["quotes"], []), undefined);
});
