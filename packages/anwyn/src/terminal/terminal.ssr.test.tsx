import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Terminal } from "./index";

describe("Terminal on the server", () => {
  it("has all its text from the start, whole", () => {
    assert.equal(typeof document, "undefined");
    const html = renderToString(
      <Terminal title="~" steps={[{ run: "npm i anwyn" }, { out: "added 1" }, { ask: "Sure?", answer: "yes" }]} />,
    );
    for (const text of ["npm i anwyn", "added 1", "Sure?", "yes"]) assert.equal(html.split(text).length, 2, text);
  });
});
