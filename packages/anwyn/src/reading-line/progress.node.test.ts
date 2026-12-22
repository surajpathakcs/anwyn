import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { between, headingAt, progressAt, readout } from "./progress";

describe("progress", () => {
  it("counts a heading once it's above the reading line, and the last at the bottom", () => {
    assert.equal(headingAt([200, 500], 100, 0, 1000), -1);
    assert.equal(headingAt([200, 500], 199, 99, 1000), 0);
    assert.equal(headingAt([200, 500], 300, 200, 201), 1);
    assert.equal(headingAt([], 300, 200, 200), -1);
  });
  it("finishes when the article's end is in view", () => {
    assert.equal(progressAt(500, 1800, 800, 5000), 0.5);
    assert.equal(progressAt(2000, 1800, 800, 5000), 1);
    assert.equal(progressAt(0, 500, 800, 5000), 1);
  });
  it("reads out the percentage and the minutes left", () => {
    assert.equal(readout(0, 1000, 238), "0%|5 min left");
    assert.equal(readout(0.99, 1000, 238), "99%|1 min left");
    assert.equal(readout(1, 1000, 238), "100%|done");
  });
  it("maps the reading line onto the rail", () => {
    assert.equal(between(150, 100, 200, 10, 30), 20);
    assert.equal(between(900, 100, 200, 10, 30), 30);
    assert.equal(between(0, 100, 100, 10, 30), 30);
  });
});
