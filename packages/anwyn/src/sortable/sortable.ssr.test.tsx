import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Sortable } from "./index";

it("Sortable on the server is a named list, in order", () => {
  const html = renderToString(
    <Sortable label="Places" items={["Skye", "Khumbu"]} onItemsChange={() => undefined} keyOf={String} nameOf={String}>
      {(place) => <b>{place}</b>}
    </Sortable>,
  );
  assert.match(html, /<ul role="list" class="anwyn-sortable-list" aria-label="Places">/);
  assert.ok(html.indexOf("<b>Skye</b>") < html.indexOf("<b>Khumbu</b>"));
  assert.match(html, /aria-label="Move Skye"/);
  assert.ok(!html.includes("Remove"));
});
