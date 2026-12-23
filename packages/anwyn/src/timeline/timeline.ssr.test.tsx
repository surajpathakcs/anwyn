import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Timeline } from "./index";

it("Timeline on the server has every year, title and detail", () => {
  const timeline = (
    <Timeline
      label="Work"
      items={[
        { id: "a", year: "2023", title: "First", detail: "Hidden words" },
        { id: "b", year: "2019", title: "Second", text: "Shown words" },
      ]}
    />
  );
  const html = renderToString(timeline);
  assert.equal(html, renderToString(timeline));
  for (const words of ["2023", "2019", "First", "Second", "Hidden words", "Shown words"])
    assert.ok(html.includes(words), words);
  assert.match(html, /<p class="anwyn-timeline-year">2019<\/p>/);
  assert.match(html, /aria-label="Work"/);
  assert.match(html, /inert=""/);
});
