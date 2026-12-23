import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Marquee } from "./index";

it("Marquee on the server has two groups, one of them hidden", () => {
  const html = renderToString(<Marquee label="Makers">Oats</Marquee>);
  assert.match(html, /role="group" aria-label="Makers"/);
  assert.equal(html.match(/>Oats</g)?.length, 2);
  assert.match(html, /aria-hidden="true" inert="">Oats</);
});
