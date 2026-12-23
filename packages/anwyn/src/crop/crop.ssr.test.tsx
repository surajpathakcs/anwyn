import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Crop } from "./index";

const nothing = (): void => undefined;

it("Crop on the server has the photo, its controls and no result yet", () => {
  const html = renderToString(<Crop src="/a.jpg" alt="A boat" onDone={nothing} onCancel={nothing} />);
  assert.match(html, /data-anwyn-state="loading"/);
  assert.match(html, /data-anwyn-shape="round"/);
  assert.match(html, /<img[^>]*src="\/a.jpg"[^>]*alt="A boat"/);
  assert.match(html, /aria-label="Move the photo"/);
  assert.match(html, /aria-valuetext="1 times"/);
  assert.match(html, />Cancel</);
  assert.match(html, /disabled=""[^>]*>Use photo</);
});

it("Crop on the server renders a blob without an address", () => {
  const html = renderToString(<Crop src={new Blob()} alt="" ratio={16 / 9} onDone={nothing} />);
  assert.doesNotMatch(html, /src="/);
  assert.match(html, /data-anwyn-shape="rect"/);
});
