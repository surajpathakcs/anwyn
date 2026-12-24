import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Popover } from "./index";

describe("Popover on the server", () => {
  const page = (
    <Popover label="Rates" defaultOpen content="£88" className="mine">
      <button type="button">Rates</button>
    </Popover>
  );
  it("renders the button and an empty panel, the same each time", () => {
    const html = renderToString(page);
    assert.match(html, /<button[^>]*aria-haspopup="dialog"[^>]*>Rates/);
    assert.match(html, /role="dialog"[^>]*aria-label="Rates"/);
    assert.match(html, /class="anwyn-popover mine" data-anwyn-theme="auto"/);
    assert.doesNotMatch(html, /£88/);
    assert.equal(html, renderToString(page));
  });
});
