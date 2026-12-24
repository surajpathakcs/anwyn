import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Select } from "./index";

const options = [
  { value: "loft", label: "Loft", detail: "£96" },
  { value: "stable", label: "Stable" },
];

it("Select on the server is its button, and a field the form can already send", () => {
  const html = renderToString(<Select label="Room" name="room" defaultValue="loft" options={options} />);
  assert.match(html, /role="combobox"[^>]*data-anwyn-theme="auto"|data-anwyn-theme="auto"[^>]*role="combobox"/);
  assert.match(html, />Loft</);
  assert.match(html, /<option value="loft" selected="">/);
  assert.doesNotMatch(html, /listbox"[^>]*id=|Stable/);
});
