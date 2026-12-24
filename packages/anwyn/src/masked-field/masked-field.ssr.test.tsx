import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { MaskedField } from "./index";

it("on the server it's written into its shape, with the rest behind it, and carries its value", () => {
  const field = <MaskedField label="Sort code" name="sort" mask="99-99-99" defaultValue="1234" />;
  const html = renderToString(field);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /value="12-34"/);
  assert.match(html, /<span>12-34<\/span>-00</);
  assert.match(html, /<select name="sort"[^>]*><option value="1234" selected=""/);
  assert.match(html, /<label for="[^"]+">Sort code</);
  assert.equal(renderToString(field), html);
});
