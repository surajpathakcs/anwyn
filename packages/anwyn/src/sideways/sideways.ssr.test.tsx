import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Sideways } from "./index";

it("Sideways on the server has every stop in a list, and renders the same twice", () => {
  const draw = (): string =>
    renderToString(
      <Sideways label="A year" heading={<h2>Seasons</h2>}>
        <p>First</p>
        <p>Second</p>
      </Sideways>,
    );
  const html = draw();
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /role="region" aria-label="A year"/);
  assert.match(html, /<li[^>]*><p>First<\/p><\/li><li[^>]*><p>Second<\/p><\/li>/);
  assert.doesNotMatch(html, /data-anwyn-state/);
  assert.equal(draw(), html);
});
