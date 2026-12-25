import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Backdrop, type BackdropKind } from "./index";

const KINDS: BackdropKind[] = ["dawn", "mist", "leaves", "water", "paper", "stars"];

describe("Backdrop on the server", () => {
  it("sends what lies over it, and the still picture of each kind", () => {
    for (const kind of KINDS) {
      const html = renderToString(<Backdrop kind={kind}>Stay</Backdrop>);
      assert.ok(html.includes("Stay") && html.includes(`data-anwyn-kind="${kind}"`));
      assert.equal(html.includes("<path"), kind === "leaves" || kind === "mist");
      assert.equal(html, renderToString(<Backdrop kind={kind}>Stay</Backdrop>));
      assert.ok(html.length < 40_000, `${kind}: ${String(html.length)} characters`);
    }
  });
  it("puts up to four colours of its own in the variables", () => {
    const html = renderToString(<Backdrop colours={["red", "blue", "tan", "teal", "pink"]} strength={7} />);
    assert.ok(html.includes("--anwyn-backdrop-4:teal") && !html.includes("pink"));
    assert.ok(html.includes("--anwyn-backdrop-strength:1"));
  });
});
