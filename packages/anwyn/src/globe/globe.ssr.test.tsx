import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Globe } from "./index";

const places = [
  { id: "a", at: [57, -6], label: "Skye", content: "Four rooms" },
  { id: "b", at: [27.7, 85.3], label: "Kathmandu" },
] as const;

describe("Globe on the server", () => {
  it("sends a whole world, the places by name and the routes in words", () => {
    const html = renderToString(
      <Globe label="Our guests" places={places} routes={[{ from: "b", to: "a" }]} defaultSelected="a" />,
    );
    for (const part of [
      'aria-label="Our guests"',
      "Skye",
      "Four rooms",
      "From Kathmandu to Skye",
      'aria-pressed="true"',
    ])
      assert.ok(html.includes(part), part);
    assert.match(html, /class="anwyn-globe-land" d="M/);
    // It doesn't know what time it is where it's read.
    assert.match(html, /anwyn-globe-night"[^>]* d=""/);
    assert.ok(!html.includes("data-anwyn-light"));
    assert.ok(html.length < 24_000, `${String(html.length)} characters`);
  });
  it("sends the night with a moment it's told", () => {
    const html = renderToString(<Globe label="x" sun={new Date(0)} />);
    assert.match(html, /anwyn-globe-night"[^>]* d="M/);
    assert.equal(html, renderToString(<Globe label="x" sun={new Date(0)} />));
  });
  it("stands a date that isn't one", () => {
    assert.ok(renderToString(<Globe label="x" sun={new Date(Number.NaN)} />).includes("anwyn-globe-land"));
  });
});
