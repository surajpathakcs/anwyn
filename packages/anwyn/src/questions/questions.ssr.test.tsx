import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Questions } from "./questions";

describe("questions on the server", () => {
  it("shows the first one whole", () => {
    const options = [{ value: "a", label: "The Byre" }];
    const html = renderToString(
      <Questions
        items={[
          { id: "1", title: "Which room?", options },
          { id: "2", title: "How long?", options },
        ]}
        onDone={() => {}}
      />,
    );
    assert.match(html, /Which room\?/);
    assert.match(html, /type="radio"/);
    assert.match(html, /1 of 2/);
    assert.doesNotMatch(html, /How long/);
    assert.doesNotMatch(renderToString(<Questions items={[]} onDone={() => {}} />), /button/);
  });
});
