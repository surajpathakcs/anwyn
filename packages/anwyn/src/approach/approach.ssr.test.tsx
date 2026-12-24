import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Approach } from "./index";

it("Approach on the server has the picture, the title once for readers, and words in reach", () => {
  const view = (
    <Approach media={<img src="/a.jpg" alt="A glen" />} title="The glen comes to you">
      <a href="#stay">Stay</a>
    </Approach>
  );
  const html = renderToString(view);
  assert.equal(html, renderToString(view));
  assert.match(html, /alt="A glen"/);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /<h2 class="anwyn-approach-title"><span>The glen<\/span> <span>comes to you<\/span><\/h2>/);
  assert.match(html, /data-anwyn-over="" aria-hidden="true"/);
  assert.match(html, /href="#stay"/);
  assert.doesNotMatch(html, /inert/);
});
