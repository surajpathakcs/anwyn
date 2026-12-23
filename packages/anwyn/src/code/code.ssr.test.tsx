import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Code } from "./index";

describe("Code on the server", () => {
  it("is coloured, real text, and the same every time", () => {
    assert.equal(typeof document, "undefined");
    const block = <Code name="a.ts" code={'\nconst a = "b";\nlet c;\n\n'} />;
    const html = renderToString(block);
    assert.equal(html, renderToString(block));
    assert.match(html, /data-kind="string">&quot;b&quot;</);
    assert.equal(html.match(/data-anwyn-line/g)?.length, 2);
  });
});
