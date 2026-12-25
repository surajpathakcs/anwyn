import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { firstTimes, sayNumbers, siteOf } from "./numbers";

describe("numbers", () => {
  it("are said short", () => {
    assert.deepEqual([[2], [3, 1], [1, 2], [4, 2, 3, 7]].map(sayNumbers), ["2", "1, 3", "1, 2", "2–4, 7"]);
  });
  it("follow the first time each is met", () => {
    assert.deepEqual(firstTimes([["b"], ["a", "b"], ["c"]]), ["b", "a", "c"]);
  });
  it("take the site from the address, if it's one", () => {
    assert.equal(siteOf("https://www.calmac.co.uk/winter?x=1"), "calmac.co.uk");
    assert.equal(siteOf("/files/1"), undefined);
    assert.equal(siteOf("mailto:morag@example.com"), undefined);
  });
});
