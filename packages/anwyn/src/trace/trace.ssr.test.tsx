import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Trace } from "./trace";

describe("trace on the server", () => {
  it("sums up what is over, closed", () => {
    const html = renderToString(
      <Trace steps={[{ id: "a", title: "Looked", state: "done", from: new Date(0), to: new Date(12_000) }]} />,
    );
    assert.match(html, /1 step<\/span>/);
    assert.match(html, /12 s/);
    assert.match(html, /aria-expanded="false"/);
  });
  it("starts open with a question, and shows no time it can't know", () => {
    const html = renderToString(
      <Trace steps={[{ id: "a", title: "Book it", state: "asking", from: new Date(0) }]} onDecide={() => undefined} />,
    );
    assert.match(html, /aria-expanded="true"/);
    assert.match(html, />Allow</);
    assert.doesNotMatch(html, /anwyn-trace-time/);
  });
});
