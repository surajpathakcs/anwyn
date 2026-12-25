import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Edge } from "./index";

describe("Edge on the server", () => {
  it("is the element itself, with nothing lit yet", () => {
    const html = renderToString(
      <Edge className="c" colour="teal" width={1.4}>
        <p>Card</p>
      </Edge>,
    );
    assert.ok(html.includes("<p>Card</p>"));
    assert.ok(html.includes("--anwyn-edge-light:teal") && html.includes("--anwyn-edge-width:1px"));
    assert.ok(!html.includes("--anwyn-edge-ring"));
  });
});
