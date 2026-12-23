import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Carousel } from "./index";

it("Carousel on the server holds every slide, the same each time", () => {
  const draw = (): string =>
    renderToString(
      <Carousel label="Rooms">
        <p>Loft</p>
        <p>Stable</p>
      </Carousel>,
    );
  const html = draw();
  assert.match(html, /aria-roledescription="carousel"/);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /aria-label="2 of 2"/);
  assert.match(html, /Loft[\s\S]*Stable/);
  assert.doesNotMatch(html, /inert/);
  assert.equal(draw(), html);
});

it("an empty Carousel is an empty rail", () => {
  assert.doesNotMatch(renderToString(<Carousel label="Rooms" />), /button|role="group"/);
});
