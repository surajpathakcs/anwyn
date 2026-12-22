import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Anatomy } from "./index";

const button = (
  <button className="b" type="button">
    Go
  </button>
);

describe("Anatomy on the server", () => {
  it("renders exactly the child", () => {
    const bare = renderToString(button);
    assert.equal(renderToString(<Anatomy>{button}</Anatomy>), bare);
    assert.equal(renderToString(<Anatomy show="always">{button}</Anatomy>), bare);
    assert.equal(renderToString(<Anatomy open>{button}</Anatomy>), bare);
    assert.equal(renderToString(<Anatomy theme="dark">{button}</Anatomy>), bare);
  });

  it("adds nothing inside a list", () => {
    const plain = renderToString(
      <ul>
        <li>a</li>
        <li>b</li>
      </ul>,
    );
    const wrapped = renderToString(
      <ul>
        <Anatomy>
          <li>a</li>
        </Anatomy>
        <li>b</li>
      </ul>,
    );
    assert.equal(wrapped, plain);
  });

  it("renders a string child as it is, and draws nothing", () => {
    // A string is not a valid child; this checks it doesn't throw. The cast is deliberate.
    const text = <Anatomy>{"just text" as unknown as React.ReactElement}</Anatomy>;
    const a = renderToString(text);
    assert.equal(a, renderToString(text));
    assert.ok(a.includes("just text"));
    assert.ok(!a.includes("anwyn-an"));
  });
});
