import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Develop, type DevelopPhoto } from "./index";

const five: DevelopPhoto[] = [0, 1, 2, 3, 4].map((i) => ({
  src: `/p${i}.jpg`,
  alt: `Alt ${i}`,
  caption: `Caption ${i}`,
}));

describe("Develop on the server", () => {
  it("renders latent photos with jitter, filters and the theme", () => {
    assert.equal(typeof window, "undefined");
    const html = renderToString(<Develop photos={five} />);
    assert.equal(html.match(/<button/g)?.length, 5);
    for (let i = 0; i < 5; i++) {
      assert.match(html, new RegExp(`alt="Alt ${i}"`));
      assert.match(html, new RegExp(`Caption ${i}`));
    }
    assert.equal(html.match(/data-anwyn-film="latent"/g)?.length, 5);
    assert.equal(html.match(/--anwyn-develop-jx:/g)?.length, 5);
    assert.equal(html.match(/<filter /g)?.length, 5);
    assert.match(html, /data-anwyn-theme="auto"/);
    assert.match(html, /data-anwyn-state="latent"/);
  });

  it("shows developed photos when the duration is 0", () => {
    const html = renderToString(<Develop photos={five} duration={0} />);
    assert.equal(html.match(/data-anwyn-film="developed"/g)?.length, 5);
    assert.match(html, /data-anwyn-state="developed"/);
  });

  it("renders the same every time", () => {
    assert.equal(
      renderToString(<Develop photos={five} seed={3} />),
      renderToString(<Develop photos={five} seed={3} />),
    );
  });
});
