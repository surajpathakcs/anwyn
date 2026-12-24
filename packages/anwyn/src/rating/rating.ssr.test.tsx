import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Rating } from "./index";

it("Rating on the server is radios, with the given one ticked and drawn", () => {
  const draw = (): string => renderToString(<Rating label="Your stay" name="stay" defaultValue={3} />);
  const html = draw();
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /--anwyn-rating-at:3/);
  assert.equal(html.match(/type="radio"[^>]*name="stay"|name="stay"[^>]*type="radio"/g)?.length, 5);
  assert.match(html, /<input[^>]*checked=""[^>]*value="3"|<input[^>]*value="3"[^>]*checked=""/);
  assert.equal(draw(), html);
});

it("Rating to look at is one picture, with nothing to press", () => {
  const html = renderToString(<Rating readOnly label="Harbour House" value={4.3} name="stay" required />);
  assert.match(html, /role="img" aria-label="Harbour House: 4.3 out of 5"/);
  assert.doesNotMatch(html, /<input|required|name=/);
});
