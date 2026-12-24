import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { MentionField } from "./index";

it("on the server it's the text as it's read, and what the form needs", () => {
  const field = (
    <MentionField
      label="Note"
      name="note"
      defaultValue="Ask @[Una](p4) for tea"
      triggers={{ "@": [{ id: "p1", name: "Ailsa" }] }}
    />
  );
  const html = renderToString(field);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /<textarea [^>]*>Ask @Una for tea<\/textarea>/);
  assert.match(html, /<option [^>]*value="Ask @\[Una\]\(p4\) for tea"/);
  assert.doesNotMatch(html, /Ailsa|role="listbox"/);
  assert.equal(html, renderToString(field));
});

it("without a name it sends nothing", () => {
  assert.doesNotMatch(renderToString(<MentionField label="Note" triggers={{}} />), /<select/);
});
