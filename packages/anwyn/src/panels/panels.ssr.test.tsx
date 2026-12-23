import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Panels } from "./index";

it("Panels on the server has every photo and word, and only the chosen one open", () => {
  const html = renderToString(
    <Panels
      label="Rooms"
      defaultValue="b"
      items={[
        { id: "a", title: "Attic", detail: "Under the roof", src: "/a.jpg", alt: "A bed" },
        { id: "b", title: "Bath", detail: "By the garden", src: "/b.jpg", alt: "A tub" },
      ]}
    />,
  );
  assert.match(html, /<ul[^>]*aria-label="Rooms"/);
  assert.match(html, /alt="A bed"/);
  assert.match(html, /alt="A tub"/);
  assert.match(html, /Under the roof/);
  assert.match(html, /By the garden/);
  assert.equal(html.match(/<li[^>]*data-open/g)?.length, 1);
  assert.match(html, /aria-expanded="false"[^>]*><span>Attic</);
  assert.match(html, /aria-expanded="true"[^>]*><span>Bath</);
  assert.equal(html.match(/<div[^>]*\sinert(=|\s|>)/g)?.length, 1);
});
