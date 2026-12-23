import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Stack } from "./index";

it("Stack on the server has every card, and renders the same twice", () => {
  const draw = (): string =>
    renderToString(
      <Stack>
        <p>First</p>
        <p>Second</p>
      </Stack>,
    );
  const html = draw();
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /<p>First<\/p>.*<p>Second<\/p>/);
  assert.equal(draw(), html);
});
