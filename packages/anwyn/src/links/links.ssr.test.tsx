import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Links, Node } from "./index";

describe("Links on the server", () => {
  it("says what goes where in words, with the things themselves", () => {
    assert.equal(typeof document, "undefined");
    const html = renderToString(
      <Links links={[{ from: "a", to: "b", label: "asks", state: "failed" }]}>
        <Node id="a">One</Node>
        <Node id="b">Two</Node>
      </Links>,
    ).replaceAll("<!-- -->", "");
    assert.match(html, /<li>a to b: asks, not getting through<\/li>/);
    assert.match(html, /One.*Two/);
    // Not an id in the page.
    assert.doesNotMatch(html, / id="/);
  });
});
