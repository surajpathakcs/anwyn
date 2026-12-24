import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Gallery } from "./index";

const photos = [
  { id: "a", src: "a.jpg", alt: "A loch", width: 1500, height: 1000, tags: ["Water"], caption: "Still" },
  { id: "b", src: "b.jpg", alt: "A hill", width: 900, height: 1100, tags: ["Hills"] },
];

it("Gallery on the server has every photo in its shape, with the others marked off", () => {
  const html = renderToString(<Gallery photos={photos} defaultTag="Water" />);
  assert.match(html, /role="radiogroup"/);
  assert.match(html, /--anwyn-gallery-ratio:1\.5/);
  assert.match(html, /data-anwyn-off=""/);
  assert.match(html, /alt="A hill"/);
  assert.match(html, /<figcaption/);
  assert.doesNotMatch(html, /<button[^>]*anwyn-gallery-frame/);
});

it("Gallery with nothing in it is quiet", () => {
  const html = renderToString(<Gallery photos={[]} />);
  assert.doesNotMatch(html, /radiogroup|<figure/);
});
