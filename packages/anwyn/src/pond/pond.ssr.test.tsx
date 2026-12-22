import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Pond } from "./index";

describe("Pond on the server", () => {
  it("renders the picture with its alt, loading, and the stone button", () => {
    const html = renderToString(<Pond src="/a.jpg" alt="A pond" />);
    assert.ok(html.includes('alt="A pond"'));
    assert.ok(html.includes('data-anwyn-theme="auto"'));
    assert.ok(html.includes('data-anwyn-state="loading"'));
    assert.ok(html.includes("Drop a stone"));
    assert.ok(html.includes('aria-hidden="true"'));
  });
  it("renders children in content mode", () => {
    const html = renderToString(<Pond>Still water</Pond>);
    assert.ok(html.includes("Still water"));
    assert.ok(html.includes("anwyn-pond-content"));
    assert.ok(!html.includes("<img"));
  });
  it("renders the same twice", () => {
    assert.equal(renderToString(<Pond src="/a.jpg" alt="x" />), renderToString(<Pond src="/a.jpg" alt="x" />));
  });
});
