import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Lightbox } from "./index";

const photos = [1, 2, 3].map((n) => ({ src: `${String(n)}.jpg`, alt: `Room ${String(n)}`, width: 900, height: 1100 }));

it("Lightbox on the server is the gallery with its shapes, and no viewer yet", () => {
  const html = renderToString(<Lightbox photos={photos} defaultOpen={1} />);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.equal(html.match(/anwyn-lightbox-thumb/g)?.length, 3);
  assert.match(html, /--anwyn-lightbox-ratio:0\.818/);
  assert.match(html, /width="900" height="1100"/);
  assert.doesNotMatch(html, /<dialog/);
});
