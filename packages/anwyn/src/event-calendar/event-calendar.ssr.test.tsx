import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { EventCalendar } from "./index";

const events = [
  { id: "boiler", title: "Boiler visit", start: "2026-12-24T10:30", end: "2026-12-24T12:00" },
  { id: "stay", title: "The Okafors", start: "2026-12-22", end: "2026-12-26" },
];

describe("EventCalendar on the server", () => {
  it("has the week and the list, so that the stylesheet can choose", () => {
    const draw = () =>
      renderToString(<EventCalendar label="The house" locale="en-GB" events={events} defaultDate="2026-12-24" />);
    const html = draw();
    assert.equal(html, draw());
    assert.match(html, /data-anwyn-theme="auto"/);
    assert.match(html, /data-anwyn-unsure/);
    assert.match(html, /data-area="hours"/);
    assert.match(html, /<h3[^>]*>Thursday/);
    assert.match(html, /aria-label="The house"/);
    assert.doesNotMatch(html, /anwyn-cal-now/);
    assert.doesNotMatch(html, /<ol[^>]*>.*<h3[^>]*>.*Boiler visit.*Boiler visit/);
  });

  it("draws an empty page of the same kind when it can't know the day", () => {
    const html = renderToString(
      <EventCalendar label="The house" locale="en-GB" events={events} days={[1, 2, 3, 4, 5]} />,
    );
    assert.equal(html.match(/class="anwyn-cal-day"/g)?.length, 5);
    assert.doesNotMatch(html, /Boiler/);
  });

  it("draws a month and a list", () => {
    const month = renderToString(<EventCalendar label="H" events={events} view="month" date="2026-12-24" />);
    assert.equal(month.match(/data-cell=/g)?.length, 35);
    const list = renderToString(<EventCalendar label="H" events={[]} view="list" date="2026-12-24" />);
    assert.match(list, /Nothing planned/);
  });
});
