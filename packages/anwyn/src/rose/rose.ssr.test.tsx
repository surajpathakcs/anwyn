import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Rose } from "./index";

describe("Rose on the server", () => {
  it("renders without a DOM and the same every time", () => {
    assert.equal(typeof window, "undefined");
    const a = renderToString(<Rose className="x" />);
    assert.equal(a, renderToString(<Rose className="x" />));
    assert.match(a, /class="x"/);
    assert.match(a, /aria-hidden="true"/);
  });
});
