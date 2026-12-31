import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { GlassCarousel } from "./index";

it("GlassCarousel on the server holds every picture and link, the same each time", () => {
  const draw = (): string =>
    renderToString(
      <GlassCarousel
        label="Walks"
        items={[
          { src: "/a.jpg", alt: "A ridge", title: "The ridge", href: "/ridge", ratio: 1.5 },
          { src: "/b.jpg", alt: "A burn" },
        ]}
      />,
    );
  const html = draw();
  assert.match(html, /aria-roledescription="carousel"/);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /<a href="\/ridge"[^>]*><img src="\/a\.jpg" alt="A ridge"/);
  assert.match(html, /aria-label="2 of 2"/);
  assert.match(html, /The ridge/);
  assert.equal(draw(), html);
});

it("an empty GlassCarousel is an empty strip", () => {
  assert.doesNotMatch(renderToString(<GlassCarousel label="Walks" items={[]} />), /<button|<img|role="group"/);
});
