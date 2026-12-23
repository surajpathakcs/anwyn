import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { RangeSlider, Slider } from "./index";

describe("Slider on a server", () => {
  it("renders real inputs with their values", () => {
    const html = renderToString(
      <>
        <Slider label="Warmth" defaultValue={40} />
        <RangeSlider label="Price" histogram={[1, 3, 2]} />
      </>,
    );
    assert.equal(html.match(/type="range"/g)?.length, 3);
    assert.match(html, /value="40"/);
  });
});
