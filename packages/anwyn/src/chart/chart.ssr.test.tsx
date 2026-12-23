import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Chart } from "./chart";

const chart = (
  <Chart
    label="Nights sold"
    x="month"
    data={[
      { month: "May", now: 40 },
      { month: "June", now: 62 },
    ]}
    series={[{ id: "now", name: "This year" }]}
  />
);

describe("chart on the server", () => {
  it("draws axes, paths and a table, the same every time", () => {
    const html = renderToString(chart);
    assert.match(html, /viewBox="0 0 640 240"/);
    assert.match(html, /class="anwyn-chart-line" d="M/);
    assert.match(html, /<caption>Nights sold<\/caption>/);
    assert.match(html, /data-anwyn-theme="auto"/);
    assert.equal(renderToString(chart), html);
  });
});
