import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { ColorField, ColorPicker } from "./index";

describe("ColorPicker on the server", () => {
  it("renders the colour, its name and its contrast, the same each time", () => {
    const page = <ColorPicker label="Door" against="#fbfaf6" swatches={["#a8452f", "oklch(50% 0.1 150)"]} />;
    const html = renderToString(page);
    assert.match(html, /role="group" aria-label="Door"/);
    assert.match(html, /data-anwyn-theme="auto"/);
    assert.match(html, /aria-valuetext="Saturation 72%, brightness 66%, Red"/);
    assert.match(html, /value="#a8452f"/);
    assert.match(html, /5\.6(<!-- -->)?:1/);
    assert.equal(html, renderToString(page));
  });
  it("renders a field with its value and no picker", () => {
    const html = renderToString(<ColorField label="Sign" defaultValue="" hint="As on the tin." />);
    assert.match(html, /<label[^>]*>Sign<\/label>/);
    assert.match(html, /As on the tin\./);
    assert.doesNotMatch(html, /role="dialog"/);
  });
});
