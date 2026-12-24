import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Calendar, DatePicker, DateRangePicker } from "./index";

it("the fields on the server hold their dates, written and as the form sends them", () => {
  const tree = (
    <>
      <DatePicker label="Sailing" name="ferry" defaultValue="2027-01-03" />
      <DateRangePicker label="Stay" name="stay" defaultValue={{ from: "2027-01-03", to: "2027-01-05" }} theme="dark" />
    </>
  );
  const html = renderToString(tree);
  assert.equal(html, renderToString(tree));
  assert.match(html, /value="3 Jan 2027"/);
  assert.match(html, /<select name="ferry"[^>]*><option value="2027-01-03" selected=""/);
  assert.match(html, /name="stay.from"[^>]*><option value="2027-01-03" selected=""/);
  assert.match(html, /name="stay.to"[^>]*><option value="2027-01-05" selected=""/);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /data-anwyn-theme="dark"/);
  assert.doesNotMatch(html, /role="dialog"/);
});

it("a calendar on the server draws the month it was told, without a today", () => {
  const html = renderToString(<Calendar defaultValue="2026-12-23" />);
  assert.match(html, /December 2026/);
  assert.match(html, /aria-label="Wednesday,? 23 December 2026"/);
  assert.doesNotMatch(html, /aria-current/);
  // With nothing to go by, it waits for the browser to say what month it is.
  assert.doesNotMatch(renderToString(<Calendar />), /role="grid"/);
});
