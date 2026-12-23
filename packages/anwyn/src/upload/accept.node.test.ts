import assert from "node:assert/strict";
import { it } from "node:test";
import { accepts, mightAccept, sift } from "./accept";

const photo = { name: "Skye.JPG", type: "image/jpeg", size: 10 };

it("accepts by ending, type and family", () => {
  assert.ok(accepts(photo));
  assert.ok(accepts(photo, ".png, .jpg"));
  assert.ok(accepts(photo, "image/*"));
  assert.ok(!accepts(photo, "application/pdf"));
});

it("only refuses a drag it's sure of", () => {
  assert.ok(!mightAccept(["application/zip"], "image/*"));
  assert.ok(mightAccept([""], "image/*"));
  assert.ok(mightAccept(["application/zip"], "image/*,.heic"));
});

it("says why each file was refused", () => {
  const big = { ...photo, size: 100 };
  const pdf = { name: "a.pdf", type: "application/pdf", size: 1 };
  const { taken, refused } = sift([pdf, big, photo, photo], { accept: "image/*", maxSize: 50, room: 1 });
  assert.equal(taken.length, 1);
  assert.deepEqual(
    refused.map((one) => one.why),
    ["type", "size", "count"],
  );
});
