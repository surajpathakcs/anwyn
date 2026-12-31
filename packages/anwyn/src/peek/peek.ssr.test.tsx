import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Peek } from "./index";

it("Peek on the server has the whole list, a place for each thumb, and no picture to load", () => {
  const html = renderToString(
    <Peek
      label="Work"
      items={[
        { id: "a", title: "Harbour", href: "/a", meta: "2025", image: { src: "/a.jpg", width: 3, height: 4 } },
        { id: "b", title: "Hill", media: <video src="/b.mp4" /> },
      ]}
    />,
  );
  assert.match(html, /<ul role="list" class="anwyn-peek-list" aria-label="Work">/);
  assert.match(html, /<a href="\/a" class="anwyn-peek-hit">/);
  assert.equal(html.match(/class="anwyn-peek-thumb"/g)?.length, 2);
  assert.match(html, /popover="manual"[^>]*inert=""/);
  assert.doesNotMatch(html, /<img|<video|<link/);
});
