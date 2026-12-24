import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { structured } from "./structured";

interface List {
  itemListElement: { position: number; name: string; item?: string }[];
}
const steps = (json: string | null): List["itemListElement"] => (JSON.parse(json ?? "") as List).itemListElement;

describe("structured", () => {
  it("numbers the steps and makes their links whole", () => {
    const list = steps(structured([{ label: "Rooms", href: "/rooms" }, { label: "Loft" }], "https://a.example"));
    assert.deepEqual(list, [
      { "@type": "ListItem", position: 1, name: "Rooms", item: "https://a.example/rooms" },
      { "@type": "ListItem", position: 2, name: "Loft" },
    ]);
  });
  it("can't be closed by a label", () => {
    const label = "</script><!--<script>alert(1)";
    const json = structured([{ label }], undefined);
    assert.ok(json && !json.includes("<"));
    assert.equal(steps(json)[0].name, label);
  });
  it("leaves out a middle step without a link, and gives up without a base", () => {
    const items = [{ label: "Home", href: "/" }, { label: "Island" }, { label: "Skye" }];
    assert.deepEqual(
      steps(structured(items, "https://a.example")).map((step) => [step.position, step.name]),
      [
        [1, "Home"],
        [2, "Skye"],
      ],
    );
    assert.equal(structured(items, undefined), null);
    assert.equal(structured(items, "not a site"), null);
  });
});
