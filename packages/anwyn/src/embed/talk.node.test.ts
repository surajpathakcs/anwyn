import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hear } from "./talk";

describe("embed messages", () => {
  it("reads YouTube's", () => {
    assert.deepEqual(hear("youtube", '{"event":"infoDelivery","info":{"currentTime":4.5}}'), { at: 4.5 });
    assert.deepEqual(hear("youtube", '{"event":"infoDelivery","info":{"playerState":0}}'), { ended: true });
    assert.deepEqual(hear("youtube", '{"event":"onStateChange","info":0}'), { ended: true });
    assert.equal(hear("youtube", '{"event":"onStateChange","info":1}'), null);
    assert.deepEqual(hear("youtube", { event: "infoDelivery", info: { playerState: 2, muted: true } }), {
      playing: false,
      muted: true,
    });
  });

  it("reads Vimeo's", () => {
    assert.deepEqual(hear("vimeo", { event: "ready" }), { ready: true });
    assert.deepEqual(hear("vimeo", '{"event":"timeupdate","data":{"seconds":7}}'), { at: 7 });
    assert.deepEqual(hear("vimeo", '{"event":"playProgress","data":{"seconds":0.196,"percent":0.001}}'), { at: 0.196 });
    assert.deepEqual(hear("vimeo", { event: "ended" }), { ended: true });
    assert.deepEqual(hear("vimeo", { event: "pause" }), { playing: false });
  });

  it("ignores anything else", () => {
    for (const data of ["nonsense", "null", 3, null, { event: "infoDelivery", info: { currentTime: "1" } }])
      assert.equal(hear("youtube", data), null);
  });
});
