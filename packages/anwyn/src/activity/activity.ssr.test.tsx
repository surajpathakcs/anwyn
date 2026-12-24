import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Activity } from "./index";

const days = [{ date: "2026-12-31", count: 3 }];

describe("Activity on the server", () => {
  it("writes the year, its words and the theme, the same each time", () => {
    const html = renderToString(<Activity days={days} label="Walks" />);
    assert.equal(html, renderToString(<Activity days={days} label="Walks" />));
    assert.match(html, /data-anwyn-theme="auto"/);
    assert.match(html, /3 in all\. Longest run 1 day/);
    assert.equal(html.match(/data-anwyn-day=/g)?.length, 365);
    assert.doesNotMatch(html, /data-anwyn-state/);
  });

  it("takes no days at all", () => {
    const html = renderToString(<Activity days={[]} label="Walks" />);
    assert.match(html, /anwyn-activity/);
    assert.doesNotMatch(html, /<table/);
  });
});
