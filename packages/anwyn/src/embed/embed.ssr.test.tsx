import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Embed } from "./index";

describe("Embed on the server", () => {
  it("is a picture with a button and a hidden link, with no frame, the same every time", () => {
    assert.equal(typeof document, "undefined");
    const film = <Embed src="https://youtu.be/aqz-KE-bpKQ" poster="/a.jpg" title="Bunny" duration={134} />;
    const html = renderToString(film);
    assert.equal(html, renderToString(film));
    assert.match(html, /aria-label="Play Bunny, 2 minutes 14 seconds"/);
    assert.match(html, />2:14</);
    assert.match(html, /data-anwyn-theme="auto"/);
    assert.match(html, /href="https:\/\/www\.youtube\.com\/watch\?v=aqz-KE-bpKQ"[^>]*hidden/);
    // Nothing of theirs is asked for: a link isn't.
    assert.equal(html.includes("<iframe"), false);
    assert.equal(html.includes("ytimg"), false);
  });

  it("asks YouTube for its picture only without one, and Vimeo for nothing", () => {
    assert.match(renderToString(<Embed src="youtu.be/aqz-KE-bpKQ" title="A" />), /i\.ytimg\.com\/vi\/aqz-KE-bpKQ/);
    assert.equal(renderToString(<Embed src="vimeo.com/123" title="A" />).includes("<img"), false);
  });

  it("never links to an unsafe address", () => {
    const html = renderToString(<Embed src="javascript:alert(1)" title="A" />);
    assert.match(html, /data-anwyn-state="error"/);
    assert.equal(html.includes("javascript:"), false);
  });
});
