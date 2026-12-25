import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { TimePicker } from "./index";

it("the field on the server holds its time, written and as the form sends it", () => {
  const tree = (
    <TimePicker label="Supper" name="supper" defaultValue="19:30" locale="en-US" hint="Served at the table" />
  );
  const html = renderToString(tree);
  assert.equal(html, renderToString(tree));
  assert.match(html, /value="7:30\sPM"/);
  assert.match(html, /<select name="supper"[^>]*><option value="19:30" selected=""/);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /Served at the table/);
  assert.doesNotMatch(html, /role="dialog"/);
});
