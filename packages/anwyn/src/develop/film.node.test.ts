import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CHANNELS, channelK, filmParams } from "./film";

const near = (a: number, b: number, eps = 1e-6): void => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

describe("film", () => {
  it("starts flat: no image, dark exponent, the latent colour as offset", () => {
    const out = new Float32Array(9);
    filmParams(0, 0.19, 0.25, 0.26, out);
    [0, 3, 6].forEach((i) => near(out[i], 0));
    [1, 4, 7].forEach((i) => near(out[i], 2.2));
    near(out[2], 0.19);
    near(out[5], 0.25);
    near(out[8], 0.26);
  });

  it("ends as the plain image", () => {
    const out = new Float32Array(9);
    filmParams(1, 0.19, 0.25, 0.26, out);
    [0, 3, 6].forEach((i) => near(out[i], 1));
    [1, 4, 7].forEach((i) => near(out[i], 1));
    [2, 5, 8].forEach((i) => near(out[i], 0));
  });

  it("brings blue up first and red last", () => {
    const kR = channelK(0.3, CHANNELS[0][0], CHANNELS[0][1]);
    const kG = channelK(0.3, CHANNELS[1][0], CHANNELS[1][1]);
    const kB = channelK(0.3, CHANNELS[2][0], CHANNELS[2][1]);
    assert.ok(kB > kG && kG > kR);
    assert.ok(kR < 0.05);
  });

  it("only ever brings the image up", () => {
    for (const [delay, span] of CHANNELS) {
      let last = -1;
      for (let i = 0; i <= 100; i++) {
        const k = channelK(i / 100, delay, span);
        assert.ok(k >= last);
        last = k;
      }
    }
  });
});
