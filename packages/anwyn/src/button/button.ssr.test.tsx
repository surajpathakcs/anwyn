import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Button } from "./index";

describe("Button on the server", () => {
  it("is a plain button that never submits by accident", () => {
    const html = renderToString(<Button>Save</Button>);
    assert.match(html, /^<button type="button"/);
    assert.match(html, /data-anwyn-tone="solid"/);
    assert.match(html, /data-anwyn-state="idle"/);
    assert.match(html, /<span role="status"[^>]*><\/span>/);
  });
  it("is a real link with an href, with nothing to announce", () => {
    const html = renderToString(
      <Button href="/work" variant="soft">
        Work
      </Button>,
    );
    assert.match(html, /^<a href="\/work"/);
    assert.ok(!html.includes("role="));
    assert.ok(!html.includes("anwyn-button-mark"));
  });
  it("can start in any status", () => {
    const html = renderToString(<Button status="busy">Save</Button>);
    assert.match(html, /aria-disabled="true"/);
    assert.match(html, />Working<\/span>/);
  });
});
