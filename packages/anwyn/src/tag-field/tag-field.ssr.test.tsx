import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { TagField } from "./index";

it("on the server it's the field with its tags, and what the form needs", () => {
  const field = <TagField label="Plants" name="plants" defaultValue={["moss", "fern"]} suggestions={["heather"]} />;
  const html = renderToString(field);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /role="combobox"/);
  assert.match(html, /aria-label="Plants, tags"/);
  assert.match(html, /aria-label="Remove fern"/);
  assert.equal(html.match(/<option [^>]*selected=""/g)?.length, 2);
  assert.doesNotMatch(html, /heather|role="listbox"/);
  assert.equal(html, renderToString(field));
});

it("without tags or suggestions it's a plain field", () => {
  const html = renderToString(<TagField label="Plants" />);
  assert.doesNotMatch(html, /<ul|<select|role="combobox"/);
});
