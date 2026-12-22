import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { HoloCard, HoloHand, HoloScreen } from "./index";

describe("Holo card on the server", () => {
  it("renders a card, a screen and a hand without a DOM", () => {
    assert.equal(typeof window, "undefined");
    const card = renderToString(<HoloCard className="c">Face</HoloCard>);
    assert.match(card, /class="anwyn-hc c"/);
    assert.match(card, /Face/);
    assert.match(renderToString(<HoloScreen>Glyph</HoloScreen>), /anwyn-hc-screen/);
    const hand = (
      <HoloHand>
        <HoloCard key="a" label="One">
          A
        </HoloCard>
        <HoloCard key="b" label="Two">
          B
        </HoloCard>
      </HoloHand>
    );
    const html = renderToString(hand);
    assert.match(html, /role="group"/);
    assert.match(html, /aria-label="Cards"/);
    assert.equal(html, renderToString(hand));
  });
});
