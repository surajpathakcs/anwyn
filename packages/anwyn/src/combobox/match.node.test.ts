import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isTaken, parts, rank } from "./match";

const named = (...labels: string[]): { label: string }[] => labels.map((label) => ({ label }));
const found = (options: { label: string }[], text: string): string[] => rank(options, text).map((one) => one.label);
const marked = (label: string, text: string): string =>
  parts(label, text)
    .map((part) => (part.found ? `[${part.text}]` : part.text))
    .join("");

describe("match", () => {
  it("pays no heed to case or accents", () => {
    assert.deepEqual(found(named("Zoë", "Ánna", "Bob"), "zoe"), ["Zoë"]);
    assert.deepEqual(found(named("Zoe"), "ZOË"), ["Zoe"]);
    assert.ok(isTaken(named("Café crème"), "  cafe   creme "));
    assert.ok(!isTaken(named("Café crème"), "cafe"));
  });

  it("wants every word, in any order", () => {
    const options = named("Walking boots", "Walking map", "Boot rack");
    assert.deepEqual(found(options, "boo walk"), ["Walking boots"]);
    assert.deepEqual(found(options, "boots map"), []);
    assert.equal(found(options, "  ").length, 3);
  });

  it("puts the best first and keeps the order of equals", () => {
    const options = [
      { label: "Seamap" },
      { label: "Atlas", keywords: "map chart" },
      { label: "Road map" },
      { label: "Map case" },
      { label: "Old map" },
    ];
    assert.deepEqual(found(options, "map"), ["Map case", "Road map", "Old map", "Seamap", "Atlas"]);
  });

  it("keeps groups in their order and drops empty ones", () => {
    const options = [
      { label: "Cot", group: "Room" },
      { label: "Map", group: "Out" },
      { label: "Dog cot", group: "Room" },
      { label: "Kite", group: "Play" },
    ];
    assert.deepEqual(found(options, "co"), ["Cot", "Dog cot"]);
    assert.deepEqual(found(options, ""), ["Cot", "Dog cot", "Map", "Kite"]);
  });

  it("marks the found letters as they're written", () => {
    assert.equal(marked("Zoë Ng", "zoe"), "[Zoë] Ng");
    assert.equal(marked("Crème brûlée", "brul cre"), "[Crè]me [brûl]ée");
    assert.equal(marked("Zoe\u0308s", "zoe"), "[Zoe\u0308]s");
    assert.equal(marked("\ufb01ne day", "fin"), "[\ufb01n]e day");
    assert.equal(marked("Seamap map", "map"), "Seamap [map]");
    assert.equal(marked("Abcd", "abc bcd"), "[Abcd]");
    assert.equal(marked("Abcd", ""), "Abcd");
  });
});
