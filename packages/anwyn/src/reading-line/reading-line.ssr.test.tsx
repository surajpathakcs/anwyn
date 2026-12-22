import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { ReadingLine } from "./index";

describe("ReadingLine on the server", () => {
  it("renders nothing without throwing", () => {
    assert.equal(typeof window, "undefined");
    assert.equal(renderToString(<ReadingLine />), "");
  });
});
