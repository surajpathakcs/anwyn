import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Video } from "./index";

describe("Video on the server", () => {
  it("is a picture with a button, a film for those without scripts, and the same every time", () => {
    assert.equal(typeof document, "undefined");
    const film = <Video src="/a.mp4" poster="/a.jpg" title="Coast" duration={134} />;
    const html = renderToString(film);
    assert.equal(html, renderToString(film));
    assert.match(html, /aria-label="Play Coast, 2 minutes 14 seconds"/);
    assert.match(html, />2:14</);
    assert.match(html, /data-anwyn-theme="auto"/);
    // The only film in it is the one a browser with scripts never reads.
    assert.equal(html.replace(/<noscript>.*<\/noscript>/s, "").includes("<video"), false);
    assert.match(html, /<noscript><video/);
  });
});
