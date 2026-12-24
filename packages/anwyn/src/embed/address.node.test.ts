import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { playerUrl, readAddress, safeLink, watchUrl, type Film } from "./address";

const yt: Film = { provider: "youtube", id: "aqz-KE-bpKQ", start: 0, tall: false };
const vm: Film = { provider: "vimeo", id: "123", start: 0, tall: false };

describe("embed addresses", () => {
  it("reads every shape of them", () => {
    for (const address of [
      "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
      "https://m.youtube.com/watch?list=x&v=aqz-KE-bpKQ",
      "youtu.be/aqz-KE-bpKQ?si=abc",
      "//www.youtube.com/embed/aqz-KE-bpKQ",
      "https://youtube.com/live/aqz-KE-bpKQ",
      "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ",
    ])
      assert.deepEqual(readAddress(address), yt, address);
    assert.deepEqual(readAddress("https://youtube.com/shorts/aqz-KE-bpKQ"), { ...yt, tall: true });
    assert.deepEqual(readAddress("https://vimeo.com/123"), vm);
    for (const address of ["https://vimeo.com/123/abcdef1234", "https://player.vimeo.com/video/123?h=abcdef1234"])
      assert.deepEqual(readAddress(address), { ...vm, hash: "abcdef1234" }, address);
  });

  it("keeps the time", () => {
    assert.equal(readAddress("youtu.be/aqz-KE-bpKQ?t=1h2m3s")?.start, 3723);
    assert.equal(readAddress("youtube.com/embed/aqz-KE-bpKQ?start=90")?.start, 90);
    assert.equal(readAddress("vimeo.com/123#t=45s")?.start, 45);
    assert.equal(readAddress("youtu.be/aqz-KE-bpKQ?t=soon")?.start, 0);
  });

  it("takes nothing else", () => {
    for (const address of [
      "",
      "javascript:alert(1)",
      "https://youtube.com.evil.example/watch?v=aqz-KE-bpKQ",
      "https://evil.example/?u=https://youtu.be/aqz-KE-bpKQ",
      "https://user@youtube.com/watch?v=aqz-KE-bpKQ",
      "https://youtube.com:8080/watch?v=aqz-KE-bpKQ",
      "https://youtube.com/watch?v=aqz-KE-bpKQ%22x",
      "https://youtube.com/watch?v=short",
      "https://youtu.be/aqz-KE-bpKQ/more",
      "https://vimeo.com/abc",
      "https://player.vimeo.com/video/1/2",
    ])
      assert.equal(readAddress(address), null, address);
    assert.deepEqual(readAddress("vimeo.com/123/%22onload"), vm);
  });

  it("writes their player's address, with ours winning", () => {
    assert.equal(
      playerUrl(yt, 12.9, { rel: "0", autoplay: "0" }, "https://a.example"),
      "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?rel=0&autoplay=1&playsinline=1&enablejsapi=1&origin=https%3A%2F%2Fa.example&start=12",
    );
    assert.equal(
      playerUrl({ ...vm, hash: "abcdef" }, 5, { title: "0&x=1" }),
      "https://player.vimeo.com/video/123?title=0%26x%3D1&autoplay=1&playsinline=1&dnt=1&h=abcdef#t=5s",
    );
  });

  it("links only to what is safe", () => {
    assert.equal(watchUrl({ ...yt, start: 3 }), "https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=3s");
    assert.equal(watchUrl({ ...vm, hash: "abcdef" }), "https://vimeo.com/123/abcdef");
    assert.equal(safeLink("https://example.com/a"), "https://example.com/a");
    assert.equal(safeLink("javascript:alert(1)"), undefined);
    assert.equal(safeLink("data:text/html,x"), undefined);
  });
});
