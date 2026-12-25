import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { shareAt, sourceOf } from "./source";

describe("what goes in a frame", () => {
  it("tells a picture, a video and a page by their address", () => {
    const kinds = [
      "/a.PNG?v=2",
      "data:image/png;base64,x",
      "https://x.example/f.webm#t=2",
      "/about",
      "https://x.example/?f=a.png",
    ];
    assert.deepEqual(kinds.map(sourceOf), ["picture", "picture", "video", "page", "page"]);
  });

  it("moves on from the first to the last of it as the page goes by", () => {
    /** A frame of 600 px that is `y` down a page of 6000, in a view of 800. */
    const at = (y: number, scrolled: number): number =>
      shareAt({ top: y - scrolled, height: 600, view: 800, scrolled, most: 5200 });
    assert.equal(at(3000, 2000), 0);
    assert.equal(at(3000, 3400), 1);
    let last = 0;
    for (let y = 2000; y < 3500; y += 50) {
      assert.ok(at(3000, y) >= last);
      last = at(3000, y);
    }
    // At the top of the page nothing has moved yet, and at the bottom it's all been seen.
    assert.equal(at(100, 0), 0);
    assert.equal(at(5300, 5200), 1);
  });

  it("holds still on a page that doesn't scroll", () => {
    assert.equal(shareAt({ top: 100, height: 300, view: 800, scrolled: 0, most: 0 }), 0);
  });
});
