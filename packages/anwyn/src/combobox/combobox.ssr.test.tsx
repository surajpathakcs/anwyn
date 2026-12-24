import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Combobox, MultiCombobox } from "./index";

const options = [
  { value: "map", label: "Map" },
  { value: "cot", label: "Cot" },
];

it("on the server it's the field with what's chosen, and what the form needs", () => {
  const html = renderToString(<Combobox label="Kit" name="kit" defaultValue="map" options={options} />);
  assert.match(html, /role="combobox"/);
  assert.match(html, /value="Map"/);
  assert.match(html, /<select name="kit"[^>]*><option value="map" selected=""/);
  assert.doesNotMatch(html, /role="listbox"|Cot/);
});

it("several are tags in a named list", () => {
  const html = renderToString(<MultiCombobox label="Kit" name="kit" defaultValue={["map", "cot"]} options={options} />);
  assert.match(html, /aria-label="Kit, chosen"/);
  assert.match(html, /aria-label="Remove Cot"/);
  assert.equal(html.match(/<option [^>]*selected=""/g)?.length, 2);
});
