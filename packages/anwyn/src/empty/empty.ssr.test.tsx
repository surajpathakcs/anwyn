import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Empty } from "./index";

it("Empty on the server has its picture and words, and an empty live region only when asked", () => {
  const html = renderToString(<Empty title="No stays yet" text="They'll show here." />);
  assert.match(html, /<svg viewBox="0 0 160 112" aria-hidden="true"/);
  assert.match(html, /No stays yet/);
  assert.doesNotMatch(html, /role=/);
  assert.match(renderToString(<Empty title="Nothing" live />), /role="status" style="[^"]*"><\/div>/);
});
