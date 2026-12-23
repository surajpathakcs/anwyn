import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Accordion } from "./index";

it("Accordion on the server has every answer, and only the given rows open", () => {
  const accordion = (
    <Accordion
      defaultValue={["b"]}
      items={[
        { id: "a", title: "A", content: "First" },
        { id: "b", title: "B", content: "Second" },
      ]}
    />
  );
  const html = renderToString(accordion);
  assert.equal(html, renderToString(accordion));
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /hidden=""><div class="anwyn-accordion-words">First/);
  assert.match(html, /role="region" aria-labelledby="[^"]+"><div class="anwyn-accordion-words">Second/);
});
