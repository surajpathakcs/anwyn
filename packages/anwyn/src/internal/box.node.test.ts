import assert from "node:assert/strict";
import { it } from "node:test";
import { cut, onto } from "./box";

it("onto and cut make the photo look like its thumbnail", () => {
  const home = { left: 100, top: 0, width: 400, height: 500 };
  const thumb = { left: 0, top: 100, width: 100, height: 100 };
  assert.equal(onto(thumb, home), "translate(-250px, -100px) scale(0.25)");
  assert.equal(cut(thumb, home, 8), "inset(50px 0px round 32px)");
  assert.equal(onto(home, home), "translate(0px, 0px) scale(1)");
});
