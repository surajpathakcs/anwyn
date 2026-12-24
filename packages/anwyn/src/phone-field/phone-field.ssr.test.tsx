import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { PhoneField } from "./index";

it("on the server it's written as its country writes it, and carries the whole number", () => {
  const field = <PhoneField label="Phone" name="phone" defaultValue="+447400123456" />;
  const html = renderToString(field);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /type="tel"/);
  assert.match(html, /value="7400 123456"/);
  assert.match(html, />GB</);
  assert.match(html, /<select name="phone"[^>]*><option value="\+447400123456" selected=""/);
  assert.equal(renderToString(field), html);
});

it("without a country it doesn't guess, and leaves the names to the browser", () => {
  const html = renderToString(<PhoneField label="Phone" />);
  assert.match(html, /aria-label="Country"/);
  assert.match(html, /class="anwyn-phone-plate"><\/span>/);
});
