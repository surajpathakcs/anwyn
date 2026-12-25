import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { smallMap } from "./photo";
import { paintPlain } from "./plain";
import { axes, toVec, type Vec } from "./sphere";
import { stillPicture } from "./still";

const SIZE = 64;
/** The colour in the middle of the world, facing a place. */
const seen = (lat: number, lng: number, sun: Vec | null = toVec(lat, lng)): [number, number, number] => {
  const out = new Uint8Array(SIZE * SIZE * 4);
  paintPlain(out, SIZE, 28, axes({ lat, lng }), sun, smallMap());
  const at = (SIZE / 2) * (SIZE + 1) * 4;
  return [out[at], out[at + 1], out[at + 2]];
};
const about = (lat: number, lng: number): string => `${String(lat)}, ${String(lng)}`;

describe("the small photograph", () => {
  it("has a whole world", () => {
    const { width, height, data } = smallMap();
    assert.equal(data.length, width * height * 4);
    assert.equal(width, 128);
  });
  it("has deserts, seas and ice where they are", () => {
    for (const [lat, lng] of [
      [24, 5],
      [22, 46],
      [-25, 134],
    ]) {
      const [r, , b] = seen(lat, lng);
      assert.ok(r > b * 1.15, `desert at ${about(lat, lng)}`);
    }
    for (const [lat, lng] of [
      [20, -45],
      [15, 65],
      [-20, -20],
    ]) {
      const [r, , b] = seen(lat, lng);
      assert.ok(b > r * 1.15, `sea at ${about(lat, lng)}`);
    }
    for (const [lat, lng] of [
      [74, -40],
      [-82, 60],
    ])
      assert.ok(Math.min(...seen(lat, lng)) > 170, `ice at ${about(lat, lng)}: ${seen(lat, lng).join()}`);
  });
});

describe("a world painted plainly", () => {
  it("is dark where the sun has gone, and lit all over without one", () => {
    assert.ok(Math.max(...seen(24, 5, toVec(0, 180))) < 25);
    assert.ok(Math.max(...seen(24, 5, null)) > 120);
  });
  it("shows the lights only by night", () => {
    const map = { width: 2, height: 1, data: new Uint8Array([0, 0, 0, 255, 0, 0, 0, 255]) };
    const red = (sun: Vec): number => {
      const out = new Uint8Array(SIZE * SIZE * 4);
      paintPlain(out, SIZE, 28, axes({ lat: 0, lng: 0 }), sun, map);
      return out[(SIZE / 2) * (SIZE + 1) * 4];
    };
    assert.ok(red(toVec(0, 180)) > 200 && red(toVec(0, 0)) < 60);
  });
  it("covers every pixel, to the corners", () => {
    const out = new Uint8Array(SIZE * SIZE * 4);
    paintPlain(out, SIZE, 28, axes({ lat: 10, lng: 170 }), null, smallMap());
    for (let i = 3; i < out.length; i += 4) assert.equal(out[i], 255);
  });
  it("makes a picture a browser can read, the same one each time", () => {
    const view = axes({ lat: 10, lng: 20 });
    const uri = stillPicture(view, null);
    const bytes = atob(uri.slice("data:image/bmp;base64,".length));
    assert.ok(bytes.startsWith("BM") && bytes.length === 54 + SIZE * SIZE * 3);
    assert.equal(uri, stillPicture(view, null));
    assert.notEqual(uri, stillPicture(view, toVec(0, 120)));
  });
});
