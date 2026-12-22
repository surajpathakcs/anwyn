import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Letter } from "./index";

describe("Letter on the server", () => {
  it("renders the folded packet with the words three times, once in the open", () => {
    assert.equal(typeof window, "undefined");
    const html = renderToString(<Letter seal="S">Dear reader</Letter>);
    assert.equal(html.split("Dear reader").length - 1, 3);
    assert.match(html, /data-anwyn-state="folded"/);
    assert.match(html, /data-anwyn-theme="auto"/);
    // No aria-hidden element opens before the sheet closes: the first one after it is a flap.
    const sheet = html.indexOf("anwyn-letter-sheet");
    const firstHidden = html.indexOf('aria-hidden="true"', sheet);
    assert.ok(sheet > 0 && sheet < firstHidden);
    assert.match(html.slice(sheet, firstHidden), /Dear reader/);
  });
  it("renders open with defaultOpen", () => {
    assert.match(renderToString(<Letter defaultOpen>x</Letter>), /data-anwyn-state="open"/);
  });
  it("presses the first two characters into the wax", () => {
    const html = renderToString(<Letter seal="Sx y">x</Letter>);
    assert.match(html, /anwyn-letter-mark">Sx</);
    assert.doesNotMatch(html, /Sx /);
  });
  it("leaves out the wax when unsealed, and the mark when plain", () => {
    assert.doesNotMatch(renderToString(<Letter seal={false}>x</Letter>), /anwyn-letter-wax/);
    const plain = renderToString(<Letter>x</Letter>);
    assert.match(plain, /anwyn-letter-wax/);
    assert.doesNotMatch(plain, /anwyn-letter-mark/);
  });
  it("renders the same every time", () => {
    assert.equal(renderToString(<Letter seal="A">x</Letter>), renderToString(<Letter seal="A">x</Letter>));
  });
});
