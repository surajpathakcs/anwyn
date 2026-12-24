import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Signature } from "./index";

it("Signature on the server has its label, its empty pad and the input a form reads", () => {
  const html = renderToString(<Signature label="Your signature" name="signature" />);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /data-anwyn-state="empty"/);
  assert.match(html, />Your signature</);
  assert.match(html, /role="img" aria-label="Not signed"/);
  assert.match(html, /name="signature"[^>]*><option value="" selected=""/);
  assert.equal(html, renderToString(<Signature label="Your signature" name="signature" />));
});
