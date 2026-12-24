import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pressed, request } from "./remote";

const now = { at: 3, playing: true, muted: false };

describe("embed keys", () => {
  it("means what people expect of them", () => {
    assert.deepEqual(pressed(" ", now), { playing: false });
    assert.deepEqual(pressed("K", { ...now, playing: false }), { playing: true });
    assert.deepEqual(pressed("m", now), { muted: true });
    assert.deepEqual(pressed("ArrowLeft", now), { at: 0 });
    assert.deepEqual(pressed("ArrowRight", now), { at: 8 });
    assert.equal(pressed("Tab", now), null);
  });

  it("asks each player in its own words", () => {
    assert.deepEqual(request("youtube", { at: 8 }), { event: "command", func: "seekTo", args: [8, true] });
    assert.deepEqual(request("youtube", { playing: false }), { event: "command", func: "pauseVideo", args: [] });
    assert.deepEqual(request("youtube", { muted: true }), { event: "command", func: "mute", args: [] });
    assert.deepEqual(request("vimeo", { at: 8 }), { method: "setCurrentTime", value: 8 });
    assert.deepEqual(request("vimeo", { playing: true }), { method: "play" });
    assert.deepEqual(request("vimeo", { muted: false }), { method: "setMuted", value: false });
  });
});
