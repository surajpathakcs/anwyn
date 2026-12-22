import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Sundial } from "./index";

const props = { latitude: 27.7172, longitude: 85.324, timeZone: "Asia/Kathmandu", place: "Kathmandu" } as const;

describe("Sundial on the server", () => {
  it("renders the dial without a shadow, hours or a time", () => {
    const realNow = Date.now;
    Date.now = () => {
      throw new Error("Date.now during render");
    };
    try {
      const html = renderToString(<Sundial {...props} />);
      assert.match(html, /role="img"/);
      assert.match(html, /aria-label="Sundial for Kathmandu"/);
      assert.match(html, /data-anwyn-state="pending"/);
      assert.match(html, /data-anwyn-theme="auto"/);
      assert.match(html, /<figcaption[^>]*>Kathmandu/);
      assert.ok(!html.includes("anwyn-sundial-shadow"));
      assert.ok(!html.includes("anwyn-sundial-hour"));
      assert.ok(!html.includes("anwyn-sundial-curve"));
      assert.equal(renderToString(<Sundial {...props} />), html);
    } finally {
      Date.now = realNow;
    }
  });
});
