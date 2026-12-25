import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { QR, toSVG } from "./index";

it("QR on the server is already the whole code", () => {
  const html = renderToString(<QR value="https://example.com" />);
  assert.match(html, /role="img" aria-label="QR code: https:\/\/example.com"/);
  assert.match(html, /viewBox="0 0 33 33"/);
  assert.equal(html.split("<path").length, 2);
});

it("toSVG is a whole file, with what's put in it made safe", () => {
  const file = toSVG({ value: 'a"<b', picture: "/p.png?a=1&b=2" });
  assert.match(file, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(file, /aria-label="QR code: a&quot;&lt;b"/);
  assert.match(file, /href="\/p.png\?a=1&amp;b=2"/);
  assert.throws(() => toSVG({ value: "a".repeat(5000) }), RangeError);
});
