import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Dust } from "./index";

describe("Dust on the server", () => {
  it("renders the picture, loading, without a button", () => {
    const html = renderToString(<Dust src="/a.jpg" alt="A river" />);
    assert.ok(html.includes('alt="A river"'));
    assert.ok(html.includes('data-anwyn-state="loading"'));
    assert.ok(!html.includes("<button"));
    assert.ok(html.includes("--anwyn-dust-focus:50% 50%"));
    assert.ok(html.includes('aria-hidden="true"'));
  });
  it("renders the same twice", () => {
    assert.equal(renderToString(<Dust src="/a.jpg" alt="x" />), renderToString(<Dust src="/a.jpg" alt="x" />));
  });
});
