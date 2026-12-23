import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { foldInto, give, leaves, visibleRadius } from "./fold";

const home = { left: 300, top: 200, width: 400, height: 300 };

describe("folding a dialog", () => {
  it("lies centre on centre with the button, cut to its size", () => {
    const button = { left: 100, top: 600, width: 120, height: 40 };
    assert.deepEqual(foldInto(button, home), { translate: "-340px 270px", inset: "130px 140px" });
  });
  it("never cuts less than nothing off, for a button bigger than the dialog", () => {
    assert.equal(foldInto({ left: 0, top: 0, width: 900, height: 900 }, home).inset, "0px 0px");
  });
  it("takes a pill's corners as they look, and leaves ordinary ones alone", () => {
    const button = { left: 0, top: 0, width: 120, height: 40 };
    assert.equal(visibleRadius("3.35544e+07px", button), "20px");
    assert.equal(visibleRadius("9999px", button), "20px");
    assert.equal(visibleRadius("8px 12.5px", button), "8px 12.5px");
    assert.equal(visibleRadius("50%", button), "50%");
  });
});

describe("pulling a drawer", () => {
  it("follows the hand out, and gives less and less the other way", () => {
    assert.equal(give(80), 80);
    assert.ok(give(-20) > -20 && give(-20) < 0);
    assert.ok(give(-200) > -45);
  });
  it("leaves when it's far enough out or thrown, and never when pulled in", () => {
    assert.equal(leaves(150, 0, 300), true);
    assert.equal(leaves(100, 0, 300), false);
    assert.equal(leaves(30, 900, 300), true);
    assert.equal(leaves(150, -900, 300), false);
    assert.equal(leaves(-5, 9000, 300), false);
  });
});
